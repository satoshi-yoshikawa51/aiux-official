/* ============================================================
   キャラクター工房｜全員共通の画風。

   画風設定（守るべき条件・タッチ・参考画像）は運営者だけが決め、
   この工房を使う全員の作画に同じものを当てる。
   利用者の画面から送られてきた画風は使わず、作画の直前にサーバー側で
   ここに保存した内容へ差し替える（＝画面を書き換えても変えられない）。

   保存先はキャラと同じ非公開の置き場。利用者ごとの cw/{uid}/ とは別の場所に置く。
   まだ何も保存していないあいだは、キットの初期値を使う。
   ============================================================ */
import { defaultStyle } from "../../../../character-workshop/dist/server/index.js";
import type { Objects } from "./objects";

export const STYLE_ROLES = ["common", "character", "background"] as const;
type Role = (typeof STYLE_ROLES)[number];
export interface StyleRule { notes: string; touch: string; image?: string }
export type SharedStyle = { hand: boolean; updated?: string } & Record<Role, StyleRule>;

const KEY = "cw/_shared/style.json";
/** 画面側で長辺1152px・90万文字以下のJPEGに縮めてから送ってくる */
const IMAGE_MAX = 1_000_000;

const text = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;
const image = (v: unknown): v is string =>
  text(v, IMAGE_MAX) && /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(v) && v.slice(v.indexOf(",") + 1).length % 4 === 0;

/** 運営者の画面から届いた画風を確かめる。決めた形以外は受け取らない */
export function parseStyle(raw: unknown): SharedStyle | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.hand !== "boolean") return null;
  const out = { hand: d.hand } as SharedStyle;
  for (const role of STYLE_ROLES) {
    const r = d[role] as Record<string, unknown> | undefined;
    if (!r || !text(r.notes, 1400) || !text(r.touch, 1400)) return null;
    if (r.image !== undefined && !image(r.image)) return null;
    out[role] = { notes: r.notes, touch: r.touch, ...(r.image ? { image: r.image } : {}) };
  }
  return out;
}

export async function readStyle(store: Objects | null): Promise<SharedStyle> {
  const bytes = await store?.get(KEY).catch(() => null);
  if (bytes) {
    try {
      const saved = parseStyle(JSON.parse(Buffer.from(bytes).toString("utf8")));
      if (saved) return saved;
    } catch { /* 壊れていたら初期値に戻す */ }
  }
  return defaultStyle as SharedStyle;
}

export async function writeStyle(store: Objects, style: SharedStyle): Promise<void> {
  await store.put(KEY, Buffer.from(JSON.stringify({ ...style, updated: new Date().toISOString() })));
}

/** 作画の依頼を、共通の画風に差し替える。利用者が足せるのは主人公の人物資料1枚だけ */
export function applyStyle(body: unknown, style: SharedStyle): unknown {
  if (!body || typeof body !== "object") return body;
  const d = body as Record<string, unknown>;
  const own = Array.isArray(d.refs) ? d.refs.filter((r) => r?.key === "model").slice(0, 1) : [];
  return {
    ...d,
    hand: style.hand,
    styles: Object.fromEntries(STYLE_ROLES.map((k) => [k, { notes: style[k].notes, touch: style[k].touch }])),
    refs: [...own, ...STYLE_ROLES.filter((k) => style[k].image).map((k) => ({ key: k, image: style[k].image }))],
  };
}
