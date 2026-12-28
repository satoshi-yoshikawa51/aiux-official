/* ============================================================
   キャラクター工房｜キャラ一覧（保存・読込）。

   キットの worker/shelf.js と同じ約束を、Vercelの制限に合わせて実装し直したもの。
   - 一覧と中身は必ず「ログイン中の本人のID」の下だけを見る。IDはURLから取らない
   - 保存は「直前に読んだ版」が合うときだけ通す。別の画面の古い内容で上書きしない（409）
   - Vercelの関数は1回4.5MBまでなので、大きいキャラは3MBごとの切れ端で受け取り、
     最後の1回で中身を検証してから「この版が最新」と台帳に書く。
     途中で止まっても、台帳に書かれるまでは前の版がそのまま残る

   画面側の相方は character-workshop/ui/shelf.js。片方だけ変えないこと。
   ============================================================ */
import { randomUUID } from "node:crypto";
import type { Config } from "./config";
import { today } from "./config";
import type { Ledger } from "./ledger";
import type { Objects } from "./objects";

const UUID = "[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
const PATH = new RegExp(`^/characters(?:/(${UUID})(?:/parts/(${UUID})/(\\d{1,2}))?)?$`);
/** 切れ端1つの上限。画面側は3,000,000バイトで切る */
const PART_MAX = 3_200_000;
const PARTS_MAX = 16;
const FILE_MAX = 40_000_000;
const MEDIA_KEY = /^(origin|model|page):[0-9a-f-]{36}$/;
const MEDIA_VALUE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

interface Entry {
  rev: string;
  time: number;
  size: number;
  parts: number;
  card: { title: string; summary: string; stage: string; photo: string };
}

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: HEADERS });
const fail = (error: string, status: number) => json({ error }, status);

const partKey = (uid: string, id: string, rev: string, i: number) => `cw/${uid}/${id}/${rev}/${i}`;

/** 保存する中身が「工房のキャラ」の形をしているか。画像はPNG/JPEG/WebPのdata URLだけ */
function validFile(text: string): boolean {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return false;
  }
  if (!file || typeof file !== "object" || Array.isArray(file)) return false;
  const { snapshot, media } = file as { snapshot?: unknown; media?: unknown };
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return false;
  if (!media || typeof media !== "object" || Array.isArray(media)) return false;
  const items = Object.entries(media as Record<string, unknown>);
  return (
    items.length <= 40 &&
    items.every(([k, v]) => MEDIA_KEY.test(k) && typeof v === "string" && MEDIA_VALUE.test(v))
  );
}

function readCard(request: Request): Entry["card"] | null {
  try {
    const raw = JSON.parse(decodeURIComponent(request.headers.get("X-Character-Card") ?? ""));
    const { title, summary, stage, photo } = raw as Record<string, unknown>;
    const all = [title, summary, stage, photo];
    if (!all.every((s): s is string => typeof s === "string" && s.length <= 140)) return null;
    if (!(title as string).trim()) return null;
    return { title, summary, stage, photo } as Entry["card"];
  } catch {
    return null;
  }
}

export async function shelf(
  request: Request,
  rel: string,
  uid: string,
  cfg: Config,
  book: Ledger | null,
  store: Objects | null,
): Promise<Response> {
  const match = rel.match(PATH);
  if (!match) return fail("人物が見つかりません。", 404);
  if (!book || !store) return fail("一覧に接続できません。", 503);
  const [, id, upload, index] = match;
  const method = request.method;

  try {
    /* —— 一覧 —— */
    if (!id) {
      if (method !== "GET") return fail("操作を確認してください。", 405);
      const all = await book.shelfList(uid);
      const entries = Object.entries(all).map(([key, value]) => {
        const e = JSON.parse(value) as Entry;
        return { id: key, rev: e.rev, time: e.time, ...e.card };
      });
      return json({ entries, after: null });
    }

    /* —— 切れ端の読み書き —— */
    if (upload) {
      const i = Number(index);
      if (method === "GET") {
        const raw = await book.shelfGet(uid, id);
        const entry = raw ? (JSON.parse(raw) as Entry) : null;
        // 読んでいる途中で別の版に替わっていたら、混ぜずに断る
        if (!entry || entry.rev !== upload || i >= entry.parts)
          return fail("別の画面で更新されました。一覧を開き直してください。", 409);
        const bytes = await store.get(partKey(uid, id, upload, i));
        if (!bytes) return fail("人物が見つかりません。", 404);
        return new Response(Buffer.from(bytes), {
          headers: { ...HEADERS, "Content-Type": "application/octet-stream" },
        });
      }
      if (method !== "PUT") return fail("操作を確認してください。", 405);
      if (i >= PARTS_MAX) return fail("画像の容量を減らしてください。", 413);
      if (Number(request.headers.get("Content-Length")) > PART_MAX)
        return fail("画像の容量を減らしてください。", 413);
      // 確定されない切れ端を延々と積まれないよう、1日の本数に上限を置く
      const taken = await book.take([{ key: `u:${uid}:parts:${today().day}`, limit: 1500, ttl: 172800 }]);
      if (taken !== 0) return fail("保存の回数が上限に達しました。明日またお試しください。", 429);
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (!bytes.length || bytes.length > PART_MAX) return fail("画像の容量を減らしてください。", 413);
      await store.put(partKey(uid, id, upload, i), bytes);
      return json({ ok: true });
    }

    /* —— 1人分を読む（先頭の切れ端と、全部で何切れか） —— */
    if (method === "GET") {
      const raw = await book.shelfGet(uid, id);
      if (!raw) return fail("人物が見つかりません。", 404);
      const entry = JSON.parse(raw) as Entry;
      const bytes = await store.get(partKey(uid, id, entry.rev, 0));
      if (!bytes) return fail("人物が見つかりません。", 404);
      return new Response(Buffer.from(bytes), {
        headers: {
          ...HEADERS,
          "Content-Type": "application/json",
          "X-Character-Version": entry.rev,
          "X-Character-Parts": String(entry.parts),
        },
      });
    }

    /* —— 保存を確定する —— */
    if (method !== "PUT") return fail("操作を確認してください。", 405);
    const expect = request.headers.get("X-Character-Version");
    const card = readCard(request);
    if (!card) return fail("一覧の表示名を確認してください。", 400);
    if (!expect || !(expect === "new" || new RegExp(`^${UUID}$`).test(expect)))
      return fail("保存形式を確認してください。", 400);
    if (request.headers.get("Content-Type") !== "application/json")
      return fail("保存形式を確認してください。", 400);

    let rev: string;
    let parts: number;
    const staged = request.headers.get("X-Character-Parts");
    if (staged) {
      // 先に切れ端で届いている。ここでは「何番の束を、何切れ」だけ受け取る
      const m = staged.match(new RegExp(`^(${UUID}):(\\d{1,2})$`));
      if (!m || Number(m[2]) < 1 || Number(m[2]) > PARTS_MAX) return fail("保存形式を確認してください。", 400);
      rev = m[1];
      parts = Number(m[2]);
    } else {
      // 小さいキャラは1回で届く
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (!bytes.length || bytes.length > PART_MAX) return fail("画像の容量を減らしてください。", 413);
      rev = randomUUID();
      parts = 1;
      await store.put(partKey(uid, id, rev, 0), bytes);
    }

    const mine = Array.from({ length: parts }, (_, i) => partKey(uid, id, rev, i));
    const discard = () => store.del(mine).catch(() => {});

    // 届いた中身を全部つないで検証する。形が違うものは台帳に載せない
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (const key of mine) {
      const bytes = await store.get(key);
      if (!bytes) {
        await discard();
        return fail("保存が途中で止まりました。もう一度お試しください。", 400);
      }
      size += bytes.length;
      if (size > FILE_MAX) {
        await discard();
        return fail("画像の容量を減らしてください。", 413);
      }
      chunks.push(bytes);
    }
    if (!validFile(Buffer.concat(chunks).toString("utf8"))) {
      await discard();
      return fail("保存形式を確認してください。", 400);
    }

    const entry: Entry = { rev, time: Date.now(), size, parts, card };
    const result = await book.shelfCommit(
      uid, id, expect, JSON.stringify(entry), size,
      cfg.limits.characters, cfg.limits.storageBytes,
    );
    if (result.status !== "ok") {
      await discard();
      return result.status === "full"
        ? fail("保存できる人数か容量の上限に達しました。", 413)
        : fail("別の画面で更新されました。", 409);
    }

    // 古い版と、確定されなかった切れ端を片づける。失敗しても保存は成立している
    try {
      const keep = `cw/${uid}/${id}/${rev}/`;
      const stale = (await store.list(`cw/${uid}/${id}/`)).filter((k) => !k.startsWith(keep));
      if (stale.length) await store.del(stale);
    } catch {}
    return json({ rev });
  } catch {
    return fail("工房の保存先に接続できません。", 503);
  }
}

/** 本人のキャラを、サーバーから全部消す */
export async function eraseAll(uid: string, book: Ledger, store: Objects): Promise<void> {
  // 先に一覧から外す。途中で止まっても「一覧にあるのに中身が無い」状態を作らない
  await book.shelfClear(uid);
  const keys = await store.list(`cw/${uid}/`);
  if (keys.length) await store.del(keys);
}
