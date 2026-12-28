/* ============================================================
   キャラクター工房｜回数と一覧の台帳。

   「あと何回使えるか」と「どのキャラの最新版はどれか」は、同時に押されても
   ずれてはいけない。Vercelの関数は何台も並んで動くので、メモリに持つと
   すり抜ける。そこで Upstash Redis に置き、**数えるのと増やすのを
   1つのスクリプトで一気に済ませる**（＝原子的な予約）。

   - Vercel上で Redis が未設定なら null を返す → 呼び出し側は生成も保存も断る
   - 手元（Vercel外）だけは、同じ動きをするメモリ版に落ちる。再起動で消える
   ============================================================ */
import { HOSTED } from "./config";

/** 上限つきのカウンタ1本。key の値が limit 未満なら通す。ttl は秒 */
export interface Check {
  key: string;
  limit: number;
  ttl: number;
}

export type CommitResult =
  | { status: "ok"; previous: string | null }
  | { status: "conflict" }
  | { status: "full" };

export interface Ledger {
  /** 全部の上限に収まるときだけ、全部を1ずつ増やす。
      戻り値: 0＝予約できた／n＝n番目の上限に当たった／-1＝運営が停止中 */
  take(checks: Check[]): Promise<number>;
  /** 予約を返す（入力の不備で生成まで進まなかったとき） */
  giveBack(keys: string[]): Promise<void>;
  /** いまの数を読むだけ */
  peek(keys: string[]): Promise<number[]>;
  shelfList(uid: string): Promise<Record<string, string>>;
  shelfGet(uid: string, id: string): Promise<string | null>;
  /** expect（"new" か直前の版）が合うときだけ差し替える。古い画面からの上書きは conflict */
  shelfCommit(
    uid: string,
    id: string,
    expect: string,
    entry: string,
    size: number,
    maxCount: number,
    maxBytes: number,
  ): Promise<CommitResult>;
  shelfClear(uid: string): Promise<void>;
}

const P = "cw:"; // 本体サイトのほかのキーと混ざらないように
const HALT = P + "halt"; // Upstashの画面で `SET cw:halt 1` すると、生成が即止まる
const shelfKey = (uid: string) => `${P}shelf:${uid}`;

/* —— Redis（Upstash REST） —— */

const TAKE = `
if redis.call('EXISTS', KEYS[1]) == 1 then return -1 end
local n = #KEYS - 1
for i = 1, n do
  if tonumber(redis.call('GET', KEYS[i + 1]) or '0') >= tonumber(ARGV[i]) then return i end
end
for i = 1, n do
  if redis.call('INCR', KEYS[i + 1]) == 1 then redis.call('EXPIRE', KEYS[i + 1], tonumber(ARGV[n + i])) end
end
return 0`;

const GIVE_BACK = `
for i = 1, #KEYS do
  if tonumber(redis.call('GET', KEYS[i]) or '0') > 0 then redis.call('DECR', KEYS[i]) end
end
return 0`;

const COMMIT = `
local cur = redis.call('HGET', KEYS[1], ARGV[1])
if ARGV[2] == 'new' then
  if cur then return {'conflict'} end
else
  if not cur or cjson.decode(cur).rev ~= ARGV[2] then return {'conflict'} end
end
local total, count = 0, 0
for _, v in ipairs(redis.call('HVALS', KEYS[1])) do
  total = total + (cjson.decode(v).size or 0)
  count = count + 1
end
if cur then total = total - (cjson.decode(cur).size or 0) else count = count + 1 end
if count > tonumber(ARGV[5]) or total + tonumber(ARGV[4]) > tonumber(ARGV[6]) then return {'full'} end
redis.call('HSET', KEYS[1], ARGV[1], ARGV[3])
return {'ok', cur or ''}`;

function redisLedger(url: string, token: string): Ledger {
  async function run<T>(command: (string | number)[]): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as { result?: T; error?: string } | null;
    if (!res.ok || !data || data.error) throw new Error("ledger unavailable");
    return data.result as T;
  }
  return {
    take: (checks) =>
      run<number>([
        "EVAL", TAKE, checks.length + 1, HALT,
        ...checks.map((c) => P + c.key),
        ...checks.map((c) => c.limit),
        ...checks.map((c) => c.ttl),
      ]),
    giveBack: async (keys) => {
      if (keys.length) await run(["EVAL", GIVE_BACK, keys.length, ...keys.map((k) => P + k)]);
    },
    peek: async (keys) => {
      if (!keys.length) return [];
      const values = await run<(string | null)[]>(["MGET", ...keys.map((k) => P + k)]);
      return values.map((v) => Number(v) || 0);
    },
    shelfList: async (uid) => {
      const flat = await run<string[]>(["HGETALL", shelfKey(uid)]);
      const out: Record<string, string> = {};
      for (let i = 0; i + 1 < flat.length; i += 2) out[flat[i]] = flat[i + 1];
      return out;
    },
    shelfGet: (uid, id) => run<string | null>(["HGET", shelfKey(uid), id]),
    shelfCommit: async (uid, id, expect, entry, size, maxCount, maxBytes) => {
      const [status, previous] = await run<string[]>([
        "EVAL", COMMIT, 1, shelfKey(uid), id, expect, entry, size, maxCount, maxBytes,
      ]);
      if (status === "ok") return { status, previous: previous || null };
      return { status: status === "full" ? "full" : "conflict" };
    },
    shelfClear: async (uid) => {
      await run(["DEL", shelfKey(uid)]);
    },
  };
}

/* —— メモリ版（手元の確認用） —— */

interface Memory {
  counters: Map<string, { n: number; until: number }>;
  shelves: Map<string, Map<string, string>>;
}

function memoryLedger(): Ledger {
  const g = globalThis as { __cwLedger?: Memory };
  const mem = (g.__cwLedger ??= { counters: new Map(), shelves: new Map() });
  const read = (key: string) => {
    const c = mem.counters.get(key);
    if (c && c.until < Date.now()) mem.counters.delete(key);
    return mem.counters.get(key)?.n ?? 0;
  };
  const sizeOf = (entry: string) => Number((JSON.parse(entry) as { size?: number }).size) || 0;
  return {
    async take(checks) {
      if (read("halt") > 0) return -1;
      const hit = checks.findIndex((c) => read(c.key) >= c.limit);
      if (hit >= 0) return hit + 1;
      for (const c of checks) {
        const cur = mem.counters.get(c.key);
        if (cur) cur.n += 1;
        else mem.counters.set(c.key, { n: 1, until: Date.now() + c.ttl * 1000 });
      }
      return 0;
    },
    async giveBack(keys) {
      for (const k of keys) {
        const c = mem.counters.get(k);
        if (c && c.n > 0) c.n -= 1;
      }
    },
    async peek(keys) {
      return keys.map(read);
    },
    async shelfList(uid) {
      return Object.fromEntries(mem.shelves.get(uid) ?? []);
    },
    async shelfGet(uid, id) {
      return mem.shelves.get(uid)?.get(id) ?? null;
    },
    async shelfCommit(uid, id, expect, entry, size, maxCount, maxBytes) {
      const shelf = mem.shelves.get(uid) ?? new Map<string, string>();
      const cur = shelf.get(id) ?? null;
      if (expect === "new" ? cur !== null : !cur || (JSON.parse(cur) as { rev: string }).rev !== expect)
        return { status: "conflict" };
      let total = 0;
      for (const v of shelf.values()) total += sizeOf(v);
      if (cur) total -= sizeOf(cur);
      if (shelf.size + (cur ? 0 : 1) > maxCount || total + size > maxBytes) return { status: "full" };
      shelf.set(id, entry);
      mem.shelves.set(uid, shelf);
      return { status: "ok", previous: cur };
    },
    async shelfClear(uid) {
      mem.shelves.delete(uid);
    },
  };
}

/** Vercel上で Redis が未設定なら null（＝生成も保存も断る側に倒す） */
export function ledger(): Ledger | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return redisLedger(url, token);
  return HOSTED ? null : memoryLedger();
}
