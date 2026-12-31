/* ============================================================
   キャラクター工房（/character-workshop/）の受け口。

   画面・設問・プロンプト・3Dモデルは、リポジトリ直下の character-workshop/
   （ChatGPTで作った元版の移植キット）がそのまま持っている。ここはそれを
   本体サイトに載せるための「受付」で、次の4つだけを足している。

   1. だれか     … 署名つきCookieの会員証（_lib/session.ts）。未ログインには入口を出す
   2. 何回まで   … OpenAIへ送る前に、回数の台帳で枠を予約する（_lib/ledger.ts）
   3. どこに保存 … 本人の分だけを読み書きする非公開の保存先（_lib/shelf.ts）
   4. 4.5MBの壁  … Vercelの関数は1回4.5MBまで。大きい保存と作画結果は切って運ぶ

   OpenAIのAPIキーはサーバーの環境変数（OPENAI_API_KEY）だけに置く。
   画面にも、ログにも、リポジトリにも出さない。設定の一覧は docs/character-workshop.md。

   ▍URLの決まり
   工房の画面は ./story のような相対URLで通信するので、**末尾スラッシュが必須**。
   本体は末尾スラッシュを外す設定なので、next.config.ts でここだけ例外にしてある。
   ============================================================ */
import { randomUUID } from "node:crypto";
import workshop from "../../../../character-workshop/dist/server/index.js";
import { BASE, HOSTED, config, today, type Config } from "../_lib/config";
import { screen, textOf } from "../_lib/guard";
import { aboutBody, gateBody, leftBody, page, ANALYTICS, SOCIAL } from "../_lib/gate";
import { ledger, type Check, type Ledger } from "../_lib/ledger";
import { objects } from "../_lib/objects";
import {
  clearCookie, ipKey, isAdmin, newAnonymousUid, readSession, safetyId, scopeOf, sessionCookie, uidFromCode,
} from "../_lib/session";
import { eraseAll, shelf } from "../_lib/shelf";
import { STYLE_ROLES, applyStyle, parseStyle, readStyle, writeStyle } from "../_lib/style";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** 作画は最長170秒待つ（キット側のタイマー）。それより長く関数を生かしておく */
export const maxDuration = 300;

/** 内容チェックに何回かかったら、その日の生成を止めるか */
const FLAG_LIMIT = 3;
const NO_STORE = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const fail = (error: string, status: number) =>
  Response.json({ error }, { status, headers: NO_STORE });

/** 文章・作画それぞれの、OpenAIへ送る前に確かめる上限の並び */
const TEXT_ROUTES = ["/story", "/interview", "/analyze-style"];
const GENERATION = [...TEXT_ROUTES, "/paint"];
/** これより大きい応答は切って返す（Vercelの4.5MB上限の手前） */
const SPILL_OVER = 3_500_000;
const SPILL_PART = 3_000_000;

function quota(cfg: Config, kind: "text" | "image", uid: string, ip: string): Check[] {
  const { day, month, minute } = today();
  const l = cfg.limits[kind];
  const k = kind === "text" ? "t" : "i";
  return [
    // 先頭から順に確かめ、最初に当たったものを理由として伝える
    { key: `u:${uid}:${k}:${day}`, limit: l.userDay, ttl: 172800 },
    { key: `u:${uid}:${k}:m:${minute}`, limit: l.userMinute, ttl: 120 },
    { key: `ip:${ip}:${k}:${day}`, limit: l.ipDay, ttl: 172800 },
    { key: `all:${k}:${day}`, limit: l.allDay, ttl: 172800 },
    { key: `all:${k}:${month}`, limit: l.allMonth, ttl: 35 * 86400 },
  ];
}

function quotaMessage(cfg: Config, kind: "text" | "image", hit: number): string {
  const n = cfg.limits[kind].userDay;
  if (hit === -1) return "ただいま生成を一時停止しています。入力した内容はこのブラウザに残っています。";
  if (hit === 2) return "操作が続いています。1分ほど置いてからお試しください。";
  if (hit === 1)
    return kind === "image"
      ? `本日の作画は上限（${n}回）に達しました。日本時間の0時に戻ります。`
      : `本日のAIとのやり取りは上限（${n}回）に達しました。回答はこのブラウザに残っています。日本時間の0時に戻ります。`;
  if (hit === 3) return "同じ回線からの利用が本日の上限に達しました。明日またお試しください。";
  if (hit === 6) return `本日の脚本の書き直し・設定の提案・チャットでの修正は、合わせて上限（${cfg.limits.scriptUserDay}回）に達しました。脚本と設定は欄で直接直せます。日本時間の0時に戻ります。`;
  return hit === 4
    ? "本日は工房全体の利用枠が上限に達しました。明日またお試しください。"
    : "今月は工房全体の利用枠が上限に達しました。来月またお試しください。";
}

/** キット（元版のサーバー処理）へ渡す。キーと本人のIDはここでだけ渡る */
function toKit(request: Request, cfg: Config, uid: string, reserved: boolean) {
  return workshop.fetch(request, {
    basePath: BASE,
    authorize: () => uid,
    // 予約はこのファイルで済ませてから呼ぶ。済んでいなければキット側が429で止める
    reserve: () => reserved,
    OPENAI_API_KEY: cfg.generation ? cfg.openaiKey : undefined,
    OPENAI_MODEL: cfg.openaiModel,
    OPENAI_IMAGE_MODEL: cfg.openaiImageModel,
    SAFETY_ID: safetyId(cfg, uid),
  });
}

/** 画面のHTMLに、アカウントの取り違え防止と、運営者向け部品の出し分けを足す */
async function workshopPage(res: Response, uid: string, admin: boolean): Promise<Response> {
  const scope = scopeOf(uid);
  // 別のタブでアカウントが替わっても、古い画面の内容を新しい人の棚に書かないよう、
  // すべての通信に「この画面はだれのものか」を添える（下の sameAccount で照合）
  const tag = `<script>(()=>{const f=window.fetch.bind(window),s=${JSON.stringify(scope)};window.fetch=(u,o={})=>f(u,{...o,headers:{...(o.headers||{}),'X-Workshop-Scope':s}});})()</script>`;
  // 「接続を確認」は運営者だけの道具
  const hide = admin ? "" : "<style>.art-row:has(#checkKey){display:none}</style>";
  // 画風設定は運営者だけ。画面はこの印を見て、入口を出すかどうかを決める（守るのはサーバー側）
  const html = (await res.text())
    .replace("</head>", () => `${SOCIAL}${ANALYTICS}${hide}${tag}</head>`)
    .replace("<body>", () => `<body data-owner="${admin ? 1 : 0}">`);
  const headers = new Headers(res.headers);
  headers.set("X-Robots-Tag", "noindex");
  // フッターのログアウトはフォーム送信。no-referrer のままだと Origin が "null" になる
  headers.set("Referrer-Policy", "same-origin");
  return new Response(html, { status: res.status, headers });
}

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  // HEAD は GET と同じ扱い（本文はNextが落とす）
  const method = request.method === "HEAD" ? "GET" : request.method;
  if (url.pathname === BASE)
    return method === "GET"
      ? new Response(null, { status: 308, headers: { Location: BASE + "/" + url.search } })
      : fail("ページが見つかりません。", 404);
  if (!url.pathname.startsWith(BASE + "/")) return fail("ページが見つかりません。", 404);
  const rel = url.pathname.slice(BASE.length);
  const cfg = config();
  const home = { Location: BASE + "/" };

  // 3Dモデルと扉絵は秘密を含まない。入口でもカズエを出すので、ログイン前から配る
  if (method === "GET" && rel.startsWith("/assets/")) return toKit(request, cfg, "assets", false);

  // 画面から出た操作か（別サイトからの送信を断る）
  const sameOrigin = request.headers.get("Origin") === url.origin;
  const uid = readSession(cfg, request);
  const book = ledger();

  /* —— 入る —— */
  if (rel === "/enter") {
    if (method !== "POST") return new Response(null, { status: 303, headers: home });
    if (!sameOrigin) return page(gateBody(cfg, "画面を開き直してください。"), 403);
    if (!book) return page(gateBody(cfg, "ただいま入口を準備中です。"), 503);
    const ip = ipKey(cfg, request);
    const { day } = today();
    // コードの総当たりを止める
    if ((await book.take([{ key: `ip:${ip}:enter:${day}`, limit: 40, ttl: 172800 }])) !== 0)
      return page(gateBody(cfg, "試行が続いています。明日またお試しください。"), 429);
    const input = await request.formData().catch(() => null);
    const code = String(input?.get("code") ?? "");
    if (input?.get("agree") !== "yes")
      return page(gateBody(cfg, "「利用について」への同意が必要です。"), 400);
    let next: string | null = null;
    // 新しいアカウントを作る入り方（合言葉・はじめる）は、1つの回線から作れる数を絞る。
    // 入り直すたびに回数の枠が新しくなるのを防ぐ
    const fresh = async () =>
      (await book.take([{ key: `ip:${ip}:new:${day}`, limit: cfg.limits.newAccountsPerIpDay, ttl: 172800 }])) === 0;
    const tooMany = () =>
      page(gateBody(cfg, "この回線から新しく始められる回数の上限です。明日またお試しください。"), 429);
    if (code.trim()) {
      const found = uidFromCode(cfg, code);
      if (!found) return page(gateBody(cfg, "招待コードを確認してください。"), 403);
      if (found.shared && !(await fresh())) return tooMany();
      next = found.uid;
    } else if (cfg.secret && cfg.access === "open") {
      if (!(await fresh())) return tooMany();
      next = newAnonymousUid();
    }
    if (!next) return page(gateBody(cfg, "招待コードを入力してください。"), 403);
    return new Response(null, {
      status: 303,
      headers: { ...home, ...NO_STORE, "Set-Cookie": sessionCookie(cfg, request, next) },
    });
  }

  // 入り直し用の入口。ログイン中でも開けて、別のコードで入るとアカウントが切り替わる
  if (rel === "/login" && method === "GET") return page(gateBody(cfg));

  /* —— ここから先はログインが要る —— */
  if (!uid) {
    if (method === "GET" && (rel === "/" || rel === "/about")) return page(gateBody(cfg));
    if (method === "GET" && rel === "/design-system") return new Response(null, { status: 303, headers: home });
    if (rel === "/leave" || rel === "/erase") return new Response(null, { status: 303, headers: home });
    return fail("ログインが必要です。", 403);
  }
  const admin = isAdmin(cfg, uid);
  const scope = scopeOf(uid);

  if (rel === "/leave" || rel === "/erase") {
    if (method !== "POST") return new Response(null, { status: 303, headers: home });
    if (!sameOrigin) return fail("画面を開き直してください。", 403);
    if (rel === "/erase") {
      const store = objects();
      if (!book || !store) return fail("保存先に接続できません。", 503);
      await eraseAll(uid, book, store);
      return page(leftBody(scope, true));
    }
    return page(leftBody(scope, false), 200, { "Set-Cookie": clearCookie(request) });
  }

  if (rel === "/about" && method === "GET") {
    const { day } = today();
    const [text, image] = book
      ? await book.peek([`u:${uid}:t:${day}`, `u:${uid}:i:${day}`]).catch(() => [0, 0])
      : [0, 0];
    return page(aboutBody(cfg, { text, image }));
  }

  if (rel === "/" && method === "GET") return workshopPage(await toKit(request, cfg, uid, false), uid, admin);
  // デザインガイドと接続確認は運営者だけ
  if (rel === "/design-system") return admin ? toKit(request, cfg, uid, false) : fail("ページが見つかりません。", 404);
  if (rel === "/connection") {
    // 止めている間は「未接続」と伝える。画面はAIなしの進め方に切り替わる
    return Response.json({ configured: !!cfg.openaiKey && cfg.generation }, { headers: NO_STORE });
  }

  // 以降は画面のスクリプトからの通信。別のアカウントの画面が残っていたら断る
  const sameAccount = request.headers.get("X-Workshop-Scope") === scope;
  const stale = () => fail("アカウントが切り替わりました。ページを読み込み直してください。", 403);

  if (rel.startsWith("/characters")) {
    if (!sameAccount) return stale();
    if (method !== "GET" && !sameOrigin) return fail("工房を開き直してください。", 403);
    return shelf(request, rel, uid, cfg, book, objects());
  }

  /* —— 切って返した応答の続きを渡す —— */
  const spilled = rel.match(/^\/parts\/([0-9a-f-]{36})\/(\d{1,2})$/);
  if (spilled && method === "GET") {
    if (!sameAccount) return stale();
    const bytes = await objects()?.get(`cw/${uid}/tmp/${spilled[1]}/${spilled[2]}`).catch(() => null);
    if (!bytes) return fail("生成結果が見つかりません。", 404);
    return new Response(Buffer.from(bytes), {
      headers: { ...NO_STORE, "Content-Type": "application/octet-stream" },
    });
  }

  if (rel === "/check-key") {
    if (!admin) return fail("ページが見つかりません。", 404);
    return toKit(request, cfg, uid, true);
  }

  /* —— 全員共通の画風（決めるのは運営者だけ） —— */
  if (rel === "/style") {
    if (!sameAccount) return stale();
    const store = objects();
    if (method === "GET") {
      const style = await readStyle(store);
      // 運営者以外には、参考画像そのものは渡さない
      if (!admin) return Response.json({ hand: style.hand, refs: STYLE_ROLES.filter((k) => style[k].image).length }, { headers: NO_STORE });
      return Response.json(style, { headers: NO_STORE });
    }
    if (!admin) return fail("ページが見つかりません。", 404);
    if (method !== "PUT") return fail("PUTが必要です。", 405);
    if (!sameOrigin) return fail("画面を開き直してください。", 403);
    if (!store) return fail("保存先に接続できません。", 503);
    const raw = await request.text();
    if (raw.length > 3_600_000) return fail("参考画像が大きすぎます。", 413);
    let style = null;
    try { style = parseStyle(JSON.parse(raw)); } catch { /* 下で断る */ }
    if (!style) return fail("画風の内容を確認してください。", 400);
    await writeStyle(store, style);
    return Response.json({ saved: true }, { headers: NO_STORE });
  }
  // 画風の分析は、画風設定の中の道具
  if (rel === "/analyze-style" && !admin) return fail("ページが見つかりません。", 404);
  if (!GENERATION.includes(rel)) return fail("ページが見つかりません。", 404);
  if (method !== "POST") return fail("POSTが必要です。", 405);
  if (!sameOrigin) return fail("画面を開き直してください。", 403);
  if (!sameAccount) return stale();

  // 作画は、送られてきた画風を使わず、運営者が決めた共通の画風に差し替えてから渡す
  if (rel === "/paint") {
    const raw = await request.text();
    let body = raw;
    try { body = JSON.stringify(applyStyle(JSON.parse(raw), await readStyle(objects()))); } catch { /* 読めない入力はキットが断る */ }
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    request = new Request(request.url, { method: "POST", headers, body });
  }

  /* —— 生成（OpenAIへ送る） —— */
  // キーが無い／止めている間は、キットが「未接続」として入力の検証だけして返す
  if (!cfg.openaiKey || !cfg.generation) return toKit(request, cfg, uid, false);
  if (!book) return fail("利用回数の記録先が未設定のため、生成を止めています。", 503);

  /* —— 送る前の内容チェック —— */
  // 規約に触れる入力はOpenAIへ送らない。繰り返す人は、その日の生成を止める
  const flagKey = `u:${uid}:flag:${today().day}`;
  const [strikes] = await book.peek([flagKey]).catch(() => [0]);
  if (strikes >= FLAG_LIMIT)
    return fail("規約に触れる可能性のある内容が続いたため、本日の生成を止めています。日本時間の0時に戻ります。", 403);
  const sending = await request.clone().json().catch(() => null);
  const blocked = await screen(cfg.openaiKey, textOf(sending));
  if (blocked) {
    await book.take([{ key: flagKey, limit: 1000, ttl: 172800 }]).catch(() => {});
    return fail(`この内容は送れません（${blocked}に当たる可能性があります）。表現を変えてお試しください。続く場合は、本日の生成を止めます。`, 422);
  }

  const kind = rel === "/paint" ? "image" : "text";
  const checks = quota(cfg, kind, uid, ipKey(cfg, request));
  // 脚本の書き直し・設定の提案（別案）・チャットでの修正は上位モデルを使うので、文章の枠に加えて別の枠でも数える
  if (rel === "/story") {
    const action = await request.clone().json().then((d) => d?.action, () => null);
    if (["script", "rewrite", "chat", "fill", "again"].includes(action))
      checks.push({ key: `u:${uid}:s:${today().day}`, limit: cfg.limits.scriptUserDay, ttl: 172800 });
  }
  let hit: number;
  try {
    hit = await book.take(checks);
  } catch {
    // 数えられないときは送らない
    return fail("利用回数を確認できませんでした。少し置いてからお試しください。", 503);
  }
  if (hit !== 0) return fail(quotaMessage(cfg, kind, hit), 429);

  const res = await toKit(request, cfg, uid, true);
  // 入力の不備でOpenAIまで行かなかった分は、枠を返す（毎分の連打よけは返さない）
  if ([400, 413, 415].includes(res.status))
    await book.giveBack(checks.filter((_, i) => i !== 1).map((c) => c.key)).catch(() => {});

  if (rel !== "/paint" || res.status !== 200) return res;
  // 作画のPNGは4.5MBを超えることがある。超えそうなら保存先に置いて、切って渡す
  const body = Buffer.from(await res.arrayBuffer());
  const store = objects();
  if (body.length <= SPILL_OVER || !store) return new Response(body, { status: 200, headers: res.headers });
  const token = randomUUID();
  const parts = Math.ceil(body.length / SPILL_PART);
  for (let i = 0; i < parts; i++)
    await store.put(`cw/${uid}/tmp/${token}/${i}`, body.subarray(i * SPILL_PART, (i + 1) * SPILL_PART), 1);
  return Response.json({ spill: { token, parts } }, { headers: NO_STORE });
}

async function guarded(request: Request): Promise<Response> {
  try {
    return await handle(request);
  } catch (error) {
    // 中身（入力やキー）はログに出さない。種類だけ残す
    console.error("[character-workshop]", error instanceof Error ? error.name : "error", HOSTED ? "" : error);
    return fail("工房で問題が起きました。入力はこのブラウザに残っています。", 500);
  }
}

export const GET = guarded;
export const POST = guarded;
export const PUT = guarded;
