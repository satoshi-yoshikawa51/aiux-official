/* ============================================================
   キャラクター工房｜本体サイトに載せた状態の通し確認。

   使い方:  npm run build のあとに  npm run cw:test
   （キット単体のテスト → このファイル、の順に走る）

   本番ビルド（next start）を一時的に立て、OpenAIだけ偽物に差し替えて、
   「本体を壊していない／未ログインと上限超過ではOpenAIへ送らない／
   AさんとBさんで中身が混ざらない／4.5MBを超える保存と作画が通る」を確かめる。
   保存先と回数の台帳はメモリ版（Vercel外の既定）。Redis と Blob の実物は
   プレビュー環境で確かめること（→ docs/character-workshop.md）。
   ============================================================ */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.CW_TEST_PORT ?? 3217);
const origin = `http://localhost:${port}`;
const base = origin + "/character-workshop";
const log = join(mkdtempSync(join(tmpdir(), "cw-test-")), "openai.log");
const lastSent = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").at(-1) : "");
const sent = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean).length : 0);

const CODE_A = "test-code-alpha-0001";
const CODE_B = "test-code-bravo-0002";
const CODE_ADMIN = "test-code-admin-0003";
const CODE_SHARED = "test-code-everyone";

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
  env: {
    ...process.env,
    NODE_OPTIONS: `--import ${join(root, "scripts/character-workshop-mock-openai.mjs")}`,
    CW_MOCK_LOG: log,
    CW_MOCK_PNG_BYTES: "4200000", // base64で約5.6MB＝切って返す経路を通す
    CW_ACCESS: "invite",
    CW_INVITE_CODES: `${CODE_A},${CODE_B},short`,
    CW_ADMIN_CODES: CODE_ADMIN,
    CW_SHARED_CODES: CODE_SHARED,
    CW_SESSION_SECRET: "test-only-secret-test-only-secret-0000",
    CW_IMAGE_PER_USER_DAY: "2",
    CW_SCRIPT_PER_USER_DAY: "1",
    OPENAI_API_KEY: "test-placeholder",
    VERCEL: "",
    UPSTASH_REDIS_REST_URL: "", KV_REST_API_URL: "", BLOB_READ_WRITE_TOKEN: "",
  },
});
let output = "";
server.stdout.on("data", (d) => (output += d));
server.stderr.on("data", (d) => (output += d));

const get = (path, headers = {}) => fetch(base + path, { headers, redirect: "manual" });
async function enter(code, extra = {}) {
  const res = await fetch(base + "/enter", {
    method: "POST", redirect: "manual",
    headers: { Origin: origin, "Content-Type": "application/x-www-form-urlencoded", ...extra },
    body: new URLSearchParams({ code, agree: "yes" }),
  });
  return { res, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
}
/** ログイン済みの1人。画面と同じく、すべての通信にアカウントの印を添える */
async function member(code) {
  const { res, cookie } = await enter(code);
  assert.equal(res.status, 303);
  assert.match(res.headers.get("set-cookie"), /HttpOnly; SameSite=Lax/);
  const html = await (await get("/", { Cookie: cookie })).text();
  const scope = html.match(/comixai-character-workshop-v1:([0-9a-f]{64})/)[1];
  const call = (path, init = {}) =>
    fetch(base + path, {
      ...init, redirect: "manual",
      headers: { Cookie: cookie, Origin: origin, "X-Workshop-Scope": scope, ...(init.headers ?? {}) },
    });
  return { cookie, scope, html, call };
}
const card = (title) => encodeURIComponent(JSON.stringify({ title, summary: "", stage: "原案", photo: "" }));
const fileOf = (media = {}) => JSON.stringify({ snapshot: { version: 2, history: [], options: [], question: "q" }, media, label: "", stamp: 1 });
const put = (who, id, body, rev = "new", headers = {}) =>
  who.call("/characters/" + id, {
    method: "PUT", body,
    headers: { "Content-Type": "application/json", "X-Character-Version": rev, "X-Character-Card": card("清十郎"), ...headers },
  });

try {
  for (let i = 0; ; i++) {
    try { await fetch(origin + "/character-workshop/assets/kazue-front.png"); break; }
    catch { if (i > 80) throw new Error("server did not start\n" + output); await new Promise((r) => setTimeout(r, 250)); }
  }

  /* —— 本体サイトはそのまま —— */
  assert.equal((await fetch(origin + "/")).status, 200);
  const slash = await fetch(origin + "/glossary/", { redirect: "manual" });
  assert.equal(slash.status, 308);
  assert.equal(new URL(slash.headers.get("location"), origin).pathname, "/glossary");
  assert.equal((await fetch(origin + "/glossary")).status, 200);
  assert.equal((await fetch(origin + "/game")).status, 200);
  console.log("Passed: 本体のトップ・用語集・/game と、末尾スラッシュの扱いは従来どおり。");

  /* —— 入口 —— */
  const bare = await get("");
  assert.equal(bare.status, 308);
  assert.equal(new URL(bare.headers.get("location"), origin).pathname, "/character-workshop/");
  const gate = await get("/");
  assert.equal(gate.status, 200);
  assert.equal(gate.headers.get("x-robots-tag"), "noindex");
  // フォーム送信で Origin が "null" にならない設定であること（ブラウザで入れなくなる）
  assert.equal(gate.headers.get("referrer-policy"), "same-origin");
  const gateHtml = await gate.text();
  assert(gateHtml.includes("招待コード") && gateHtml.includes("kazueCanvas") && !gateHtml.includes("openShelf"));
  // URLを貼ったときのカード（OGP）は、入る前の画面にも出す。画像は実在する
  assert(gateHtml.includes('property="og:image" content="https://comixai.dev/og/character-workshop-v2.png"') && gateHtml.includes('summary_large_image'));
  assert(existsSync(new URL("../public/og/character-workshop-v2.png", import.meta.url)));
  // 計測（GA）は本番だけ。手元とプレビューのデータを混ぜない
  assert(!gateHtml.includes("googletagmanager"));
  assert.equal((await get("/assets/kazue-3d.js")).status, 200);
  for (const path of ["/characters", "/connection", "/design-system/x", "/parts/x/0"]) assert.equal((await get(path)).status, 403);
  const anonymous = await fetch(base + "/paint", { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: "{}" });
  assert.equal(anonymous.status, 403);
  assert.equal((await enter("wrong-code-000000")).res.status, 403);
  assert.equal((await enter("short")).res.status, 403); // 短いコードは設定されていても無効
  assert.equal((await enter(CODE_A, { Origin: "https://evil.test" })).res.status, 403);
  assert.equal((await get("/", { Cookie: "cw_session=i_" + "0".repeat(32) + ".9999999999.forged" })).status, 200);
  assert((await (await get("/", { Cookie: "cw_session=i_" + "0".repeat(32) + ".9999999999.forged" })).text()).includes("招待コード"));
  assert.equal(sent(), 0);
  console.log("Passed: 未ログインは入口だけ。偽の会員証・別サイトからの送信・誤ったコードは通らず、OpenAIへは何も送られない。");

  /* —— アカウントの分離 —— */
  const a = await member(CODE_A), b = await member(CODE_B), a2 = await member(CODE_A);
  assert.notEqual(a.scope, b.scope);
  assert.equal(a.scope, a2.scope); // 同じコードなら別の端末でも同じ人
  assert.equal((await get("/", { Cookie: a.cookie })).headers.get("referrer-policy"), "same-origin");
  assert(a.html.includes("openShelf") && a.html.includes("ログアウト") && a.html.includes("X-Workshop-Scope"));
  const id = crypto.randomUUID();
  const saved = await put(a, id, fileOf());
  assert.equal(saved.status, 200);
  const { rev } = await saved.json();
  assert.equal((await (await a.call("/characters")).json()).entries.length, 1);
  assert.equal((await (await a2.call("/characters")).json()).entries[0].title, "清十郎");
  assert.equal((await (await b.call("/characters")).json()).entries.length, 0);
  assert.equal((await b.call("/characters/" + id)).status, 404);
  assert.equal((await b.call(`/characters/${id}/parts/${rev}/0`)).status, 409);
  // Bさんの会員証に、Aさんの画面の印を付けても通らない
  assert.equal((await fetch(base + "/characters", { headers: { Cookie: b.cookie, "X-Workshop-Scope": a.scope } })).status, 403);
  // 同じIDでBさんが保存しても、Aさんの分は変わらない
  assert.equal((await put(b, id, fileOf())).status, 200);
  assert.equal((await a.call("/characters/" + id)).headers.get("x-character-version"), rev);
  console.log("Passed: AさんとBさんで一覧も中身も混ざらない。別アカウントの画面が残っていても書き込めない。");

  /* —— 全員共通の合言葉：入口は同じでも、人ごとに別のアカウント —— */
  const s1 = await member(CODE_SHARED), s2 = await member(CODE_SHARED);
  assert.notEqual(s1.scope, s2.scope);
  const sid = crypto.randomUUID();
  assert.equal((await put(s1, sid, fileOf())).status, 200);
  assert.equal((await (await s1.call("/characters")).json()).entries.length, 1);
  assert.equal((await (await s2.call("/characters")).json()).entries.length, 0);
  assert.equal((await s2.call("/characters/" + sid)).status, 404);
  // 署名に合言葉が入っているので、IDだけ差し替えた会員証は通らない
  const forged = s1.cookie.replace(/s_[0-9a-f]{32}/, "s_" + "1".repeat(32));
  assert((await (await get("/", { Cookie: forged })).text()).includes("招待コード"));
  console.log("Passed: 共通の合言葉で入った2人は、一覧も中身も別。会員証のIDを書き換えても入れない。");

  /* —— 版の検証と中身の検証 —— */
  assert.equal((await put(a, id, fileOf(), "new")).status, 409);
  assert.equal((await put(a, id, fileOf(), crypto.randomUUID())).status, 409);
  assert.equal((await put(a, id, "not json", rev)).status, 400);
  assert.equal((await put(a, id, fileOf({ "page:x": "data:text/html;base64,AAAA" }), rev)).status, 400);
  assert.equal((await put(a, id, fileOf(), rev, { Origin: "https://evil.test" })).status, 403);
  assert.equal((await a.call("/characters/" + id)).headers.get("x-character-version"), rev);

  /* —— 4.5MBを超える保存：切って送り、切って受け取る —— */
  const art = "page:" + crypto.randomUUID();
  const big = fileOf({ [art]: "data:image/png;base64," + "A".repeat(7_200_000) });
  const bytes = new Blob([big]), slice = 3_000_000, upload = crypto.randomUUID(), count = Math.ceil(bytes.size / slice);
  assert.equal(count, 3);
  for (let i = 0; i < count; i++) {
    const part = await a.call(`/characters/${id}/parts/${upload}/${i}`, { method: "PUT", body: bytes.slice(i * slice, (i + 1) * slice), headers: { "Content-Type": "application/octet-stream" } });
    assert.equal(part.status, 200);
  }
  // 確定するまでは、前の版がそのまま読める
  assert.equal((await a.call("/characters/" + id)).headers.get("x-character-version"), rev);
  const commit = await put(a, id, "{}", rev, { "X-Character-Parts": `${upload}:${count}` });
  assert.equal(commit.status, 200);
  assert.equal((await commit.json()).rev, upload);
  const first = await a.call("/characters/" + id);
  assert.equal(first.headers.get("x-character-parts"), "3");
  const pieces = [await first.blob()];
  for (let i = 1; i < 3; i++) pieces.push(await (await a.call(`/characters/${id}/parts/${upload}/${i}`)).blob());
  assert.equal(await new Blob(pieces).text(), big);
  for (const piece of pieces) assert(piece.size < 4_500_000);
  assert.equal((await put(a, id, "{}", upload, { "X-Character-Parts": `${crypto.randomUUID()}:2` })).status, 400); // 届いていない束は確定できない
  console.log("Passed: 古い版・壊れた中身・画像以外は保存されない。7MBのキャラを3つに切って保存し、同じ中身で読み戻せる。");

  /* —— 回数の上限 —— */
  const settings = { hand: true, look: "黒髪", portrait: "強がる", voice: "黙れ", scene: ["対面", "動揺", "急変", "別れ"], dialogue: false, refs: [], styles: Object.fromEntries(["common", "character", "background"].map((k) => [k, { notes: k, touch: k }])) };
  const paint = (who, body = settings) => who.call("/paint", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  assert.equal((await paint(b, {})).status, 400); // 入力の不備は1日の枠を使わない（毎分の連打よけには数える）
  assert.equal(sent(), 0);
  const drawn = await paint(a);
  assert.equal(drawn.status, 200);
  const { spill } = await drawn.json();
  assert.equal(spill.parts, 2);
  const png = [];
  for (let i = 0; i < spill.parts; i++) {
    const part = await a.call(`/parts/${spill.token}/${i}`);
    assert.equal(part.status, 200);
    png.push(await part.blob());
  }
  assert.equal((await b.call(`/parts/${spill.token}/0`)).status, 404);
  assert(JSON.parse(await new Blob(png).text()).png.startsWith("iVBORw0KGgo"));
  assert.equal((await paint(a2)).status, 200); // 同じ人の別端末も同じ枠
  assert.equal(sent(), 2);
  const over = await paint(a);
  assert.equal(over.status, 429);
  assert.match((await over.json()).error, /上限（2回）/);
  assert.equal(sent(), 2);
  assert.equal((await paint(b)).status, 200); // Bさんの枠は別
  assert.equal((await a.call("/check-key", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 404);
  const admin = await member(CODE_ADMIN);
  assert.equal((await admin.call("/check-key", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 200);
  assert.equal((await get("/design-system", { Cookie: admin.cookie })).status, 200);
  assert.equal((await get("/design-system", { Cookie: a.cookie })).status, 404);
  assert((await (await get("/about", { Cookie: a.cookie })).text()).includes("あと 0回"));

  /* —— 画風は運営者が決め、全員に当たる —— */
  const jpeg = "data:image/jpeg;base64,/9j/" + "A".repeat(400);
  const look = { hand: false, common: { notes: "白を広く", touch: "細い線", image: jpeg }, character: { notes: "目を大きく", touch: "かすれ" }, background: { notes: "省略", touch: "揺れ" } };
  const setStyle = (who, body = look) => who.call("/style", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  assert(a.html.includes('<body data-owner="0">') && admin.html.includes('<body data-owner="1">'));
  assert.deepEqual(await (await b.call("/style")).json(), { hand: true, refs: 0 }); // 決める前は初期値
  assert.equal((await setStyle(a)).status, 404);
  assert.equal((await a.call("/analyze-style", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 404);
  assert.equal((await setStyle(admin, { ...look, common: { notes: "x", touch: "y", image: "https://example.com/a.jpg" } })).status, 400);
  assert.equal((await setStyle(admin)).status, 200);
  assert.deepEqual(await (await b.call("/style")).json(), { hand: false, refs: 1 }); // 参考画像そのものは渡さない
  assert.equal((await (await admin.call("/style")).json()).common.image, jpeg);
  // 運営者自身の作画で確かめる：画面が何を送っても、決めた画風（参考画像つき）に差し替わる
  const before = sent();
  assert.equal((await paint(admin, { ...settings, refs: [{ key: "common", image: "data:image/jpeg;base64,/9j/" + "B".repeat(400) }] })).status, 200);
  assert.equal(sent(), before + 1);
  assert(lastSent().includes("/images/edits"));
  // 脚本の書き直しは、文章の枠とは別に1人1日の回数で止まる
  const rescript = () => b.call("/story", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "script", mode: "seed", idea: "剣士", facts: {}, history: [{ q: "どうする？", a: "黙る" }], context: "", images: [], sheet: "本質：強がる", previous: [] }) });
  assert.notEqual((await rescript()).status, 429);
  const tooMany = await rescript();
  assert.equal(tooMany.status, 429);
  assert.match((await tooMany.json()).error, /合わせて上限（1回）/);
  // ログイン中でも入口を開けて、別のコードで入り直せる
  const again = await get("/login", { Cookie: a.cookie });
  assert.equal(again.status, 200);
  assert((await again.text()).includes('action="./enter"'));
  /* —— 送る前の内容チェック —— */
  const sentBefore = sent();
  for (let i = 0; i < 5; i++) {
    const stopped = await paint(b, { ...settings, look: "MOCK_FLAG" });
    assert.equal(stopped.status, 422);
    assert.match((await stopped.json()).error, /この内容は送れません/);
  }
  // 5回かかった人は、ふつうの内容でもその日は止まる。ほかの人には影響しない
  const banned = await paint(b);
  assert.equal(banned.status, 403);
  assert.match((await banned.json()).error, /本日の生成を止めています/);
  assert.equal(sent(), sentBefore);
  console.log("Passed: 規約に触れる入力はOpenAIへ送らない。5回続いた人は、その日の生成が止まる。");
  console.log("Passed: 画風を決められるのは運営者だけ。決めた画風は、だれの作画にもサーバー側で当たる。");
  console.log("Passed: 作画は1人1日2回で止まり、超えた分はOpenAIへ送られない。5.6MBの作画結果を切って受け取れる。接続確認とデザインガイドは運営者だけ。");

  /* —— 消す・出る —— */
  assert.equal((await a.call("/erase", { method: "POST" })).status, 200);
  assert.equal((await (await a.call("/characters")).json()).entries.length, 0);
  assert.equal((await (await b.call("/characters")).json()).entries.length, 1);
  const left = await a.call("/leave", { method: "POST" });
  assert.match(left.headers.get("set-cookie"), /cw_session=; .*Max-Age=0/);
  console.log("Passed: 自分のデータだけを消せる。ログアウトで会員証が消える。");
} finally {
  server.kill();
}
