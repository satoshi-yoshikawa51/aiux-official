/* ============================================================
   キャラクター工房｜だれが使っているかを決める。

   本体サイトにはログインが無いので、工房だけの小さな会員証を持つ。
   - 会員証は署名つきのCookie（HttpOnly・工房のパス限定）。中身は内部IDと期限だけ
   - 内部IDは必ずサーバーで作る。ブラウザから届いたIDやヘッダーは信用しない
   - 招待コードで入った人は「コードから導いたID」になる。同じコードなら
     別の端末でも同じ人として続きが開ける。コードを設定から消せば、その人は入れなくなる
   - 共通の合言葉（CW_SHARED_CODES）で入った人は、そのブラウザだけのID。
     合言葉は入口を通すだけで、棚も回数も人ごとに別。合言葉を変えると全員入り直しになる
   - 「はじめる」で入った人（open のとき）は、そのブラウザだけの使い捨てID
   ============================================================ */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { BASE, type Config } from "./config";

const COOKIE = "cw_session";
const DAYS = 30;

const hmac = (secret: string, text: string) =>
  createHmac("sha256", secret).update(text).digest("hex");

function inviteUid(cfg: Config, code: string): string {
  return "i_" + hmac(cfg.secret, "invite:" + code).slice(0, 32);
}

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function isAdmin(cfg: Config, uid: string): boolean {
  return cfg.adminCodes.some((code) => sameText(inviteUid(cfg, code), uid));
}

/** いまの設定で、このIDは工房に入ってよいか */
function allowed(cfg: Config, uid: string): boolean {
  if (!cfg.secret) return false;
  if (isAdmin(cfg, uid)) return true; // 運営者は closed でも入れる
  if (cfg.access === "closed") return false;
  if (uid.startsWith("i_")) return cfg.inviteCodes.some((c) => sameText(inviteUid(cfg, c), uid));
  // 合言葉で入った人。合言葉が合っているかは、会員証の署名で確かめる（下の signature）
  if (uid.startsWith("s_")) return cfg.sharedCodes.length > 0;
  return cfg.access === "open" && /^a_[0-9a-f]{32}$/.test(uid);
}

/** 招待コード → 内部ID。合わなければ null。
    共通の合言葉なら、その場で新しいIDを作る（shared: true。呼び出し側で作成数を絞る） */
export function uidFromCode(cfg: Config, code: string): { uid: string; shared: boolean } | null {
  const trimmed = code.trim();
  if (!cfg.secret || trimmed.length < 8 || trimmed.length > 100) return null;
  const uid = inviteUid(cfg, trimmed);
  if (allowed(cfg, uid)) return { uid, shared: false };
  if (cfg.access !== "closed" && cfg.sharedCodes.some((c) => sameText(c, trimmed)))
    return { uid: "s_" + randomBytes(16).toString("hex"), shared: true };
  return null;
}

/** 会員証の署名。合言葉で入った人の分は合言葉も混ぜるので、合言葉を変えると無効になる */
function signatures(cfg: Config, uid: string, exp: string): string[] {
  const text = `v1.${uid}.${exp}`;
  if (!uid.startsWith("s_")) return [hmac(cfg.secret, text)];
  return cfg.sharedCodes.map((code) => hmac(cfg.secret + ":shared:" + code, text));
}

export function newAnonymousUid(): string {
  return "a_" + randomBytes(16).toString("hex");
}

/** Cookieを検証して内部IDを返す。未ログイン・期限切れ・改ざん・取り消し済みは null */
export function readSession(cfg: Config, request: Request): string | null {
  if (!cfg.secret) return null;
  const found = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(COOKIE + "="));
  if (!found) return null;
  const [uid, exp, sig, extra] = found.slice(COOKIE.length + 1).split(".");
  if (!uid || !exp || !sig || extra !== undefined) return null;
  if (!/^[ias]_[0-9a-f]{32}$/.test(uid) || !/^\d{1,12}$/.test(exp)) return null;
  if (!signatures(cfg, uid, exp).some((good) => sameText(sig, good))) return null;
  if (Number(exp) * 1000 < Date.now()) return null;
  return allowed(cfg, uid) ? uid : null;
}

function cookie(request: Request, value: string, maxAge: number): string {
  const https =
    new URL(request.url).protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  return [
    `${COOKIE}=${value}`,
    `Path=${BASE}`,
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
    https ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function sessionCookie(cfg: Config, request: Request, uid: string): string {
  const exp = Math.floor(Date.now() / 1000) + DAYS * 86400;
  return cookie(request, `${uid}.${exp}.${signatures(cfg, uid, String(exp))[0]}`, DAYS * 86400);
}

export function clearCookie(request: Request): string {
  return cookie(request, "", 0);
}

/** ブラウザ側の下書き・画像DBの名前に付く、アカウントごとの印。
    キット（worker/index.js）と同じ計算にしておくこと */
export function scopeOf(uid: string): string {
  return createHash("sha256").update("character-workshop:" + uid).digest("hex");
}

/** IPは生のまま保存せず、鍵つきで潰してから回数制限のキーに使う */
/**
 * OpenAIへ添える、利用者ごとの匿名の番号（safety_identifier）。
 * 規約違反があったとき、OpenAIがアカウント全体ではなく「その利用者」を対象にできる。
 * 会員証のIDそのものは渡さず、秘密の鍵で変換した値だけを渡す
 */
export function safetyId(cfg: Config, uid: string): string {
  return "cw_" + hmac(cfg.secret || "no-secret", "safety:" + uid).slice(0, 40);
}

export function ipKey(cfg: Config, request: Request): string {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  return hmac(cfg.secret || "no-secret", "ip:" + ip).slice(0, 20);
}
