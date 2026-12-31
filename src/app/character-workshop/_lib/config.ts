/* ============================================================
   キャラクター工房｜運用の設定をここ1か所に集める。

   値はすべて環境変数から読む。**秘密の値（APIキー・署名用の鍵・招待コード）を
   ここに直書きしない。** 手順と一覧は docs/character-workshop.md。

   既定値は「何も設定しなければ動かない／お金がかからない」側に倒してある。
   公開範囲も上限も、環境変数で明示して初めて開く。
   ============================================================ */

/** 工房のURL接頭辞。末尾スラッシュなし（キットの basePath と同じ決まり） */
export const BASE = "/character-workshop";

export type AccessMode = "closed" | "invite" | "open";

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function list(name: string): string[] {
  return (process.env[name] ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    // 短いコードは総当たりで当たるので、設定されていても無視する
    .filter((s) => s.length >= 8 && s.length <= 100);
}

/** Vercel上で動いているか。ここが true のときはメモリ保存に逃げない */
export const HOSTED = !!process.env.VERCEL;
const DEV = process.env.NODE_ENV === "development";

export function config() {
  const raw = process.env.CW_ACCESS;
  // 手元の開発サーバーだけは、設定なしで開く
  const access: AccessMode =
    raw === "open" || raw === "invite" || raw === "closed" ? raw : DEV ? "open" : "closed";

  const envSecret = process.env.CW_SESSION_SECRET?.trim() ?? "";
  // 署名用の鍵。Vercel上で未設定・短すぎなら、誰も入れない（＝空文字）
  const secret =
    envSecret.length >= 32 ? envSecret : HOSTED ? "" : "local-preview-only-not-a-secret-0000";

  return {
    access,
    secret,
    inviteCodes: list("CW_INVITE_CODES"),
    /** 全員に同じものを配る合言葉。入口を通すだけで、アカウントは端末ごとに別になる */
    sharedCodes: list("CW_SHARED_CODES"),
    /** 運営者のコード。招待コードとしても通り、接続確認とデザインガイドを開ける */
    adminCodes: list("CW_ADMIN_CODES"),
    /** "off" にすると生成（OpenAIへの送信）だけ止まる。閲覧と保存は生きる */
    generation: process.env.CW_GENERATION !== "off",
    openaiKey: process.env.OPENAI_API_KEY?.trim() || undefined,
    openaiModel: process.env.OPENAI_MODEL?.trim() || undefined,
    openaiImageModel: process.env.OPENAI_IMAGE_MODEL?.trim() || undefined,

    limits: {
      /** 文章（質問づくり・人物シート・画風の分析）。1キャラで最大30回ほど使う */
      text: {
        userDay: int("CW_TEXT_PER_USER_DAY", 120),
        ipDay: int("CW_TEXT_PER_IP_DAY", 240),
        allDay: int("CW_TEXT_ALL_DAY", 1500),
        allMonth: int("CW_TEXT_ALL_MONTH", 15000),
        userMinute: 20,
      },
      /** 作画（4コマ1ページ）。いちばん高いので枠を別にして絞る。
       *  月の上限＝月の予算÷1枚の費用（約15円と見て月1.5万円）。1日は月の1割、1人は「描く→直す→描き直す」で2キャラ分 */
      image: {
        userDay: int("CW_IMAGE_PER_USER_DAY", 5),
        ipDay: int("CW_IMAGE_PER_IP_DAY", 10),
        allDay: int("CW_IMAGE_ALL_DAY", 100),
        allMonth: int("CW_IMAGE_ALL_MONTH", 1000),
        userMinute: 2,
      },
      /** 上位モデルで書くもの（脚本の書き直し・人物シートの更新・設定の提案と別案・チャットでの修正）。文章の枠に加えて別に絞る */
      scriptUserDay: int("CW_SCRIPT_PER_USER_DAY", 20),
      /** 保存できるキャラ数と、1人あたりの合計容量 */
      characters: int("CW_CHARACTERS_PER_USER", 30),
      storageBytes: int("CW_STORAGE_MB_PER_USER", 150) * 1024 * 1024,
      /** 「はじめる」で作れる新規アカウント数（open のとき・1つのIPから1日） */
      newAccountsPerIpDay: 5,
    },
  };
}

export type Config = ReturnType<typeof config>;

/** 日付の区切りは日本時間 */
export function today(): { day: string; month: string; minute: string } {
  const iso = new Date(Date.now() + 9 * 3600 * 1000).toISOString();
  return { day: iso.slice(0, 10), month: iso.slice(0, 7), minute: iso.slice(0, 16) };
}
