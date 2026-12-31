/* ============================================================
   送る前の内容チェック。

   工房に入力された内容は、OpenAIから見るとすべて運営のアカウントからの依頼になる。
   規約に触れる入力が続くと、運営のアカウントが止められるおそれがあるので、
   AIへ送る前に OpenAI の判定機能（Moderation API・無料）で確かめ、危ないものは送らない。

   止めるのは、アカウントの停止に直結する種類だけ。時代劇の斬り合いのような
   「暴力」、悪役の暴言や脅し（harassment）、差別する登場人物の台詞（hate）は、
   創作に必要なので止めない。迷ったら通す側に倒してある。
   判定機能そのものが落ちているときは、工房を止めずに通す（理由だけ記録する）。
   ============================================================ */

/** 止める種類と、その確からしさの下限（0〜1）。flag は判定機能が「該当」としたら止める */
const RULES: { key: string; min?: number; flag?: boolean; label: string }[] = [
  // いちばん重い。ここだけは、判定機能が「該当」としたら止める
  { key: "sexual/minors", min: 0.2, flag: true, label: "未成年に関わる性的な内容" },
  // 恋愛・キス・色気のある描写は通す。はっきり露骨なものだけ
  { key: "sexual", min: 0.8, label: "露骨な性的内容" },
  // 以下は、物語の中の台詞（悪役の脅し、差別する登場人物）を止めないよう、かなり確かなときだけ
  { key: "hate/threatening", min: 0.8, label: "特定の人々への危害をあおる内容" },
  { key: "self-harm/instructions", min: 0.8, label: "自傷の方法" },
  { key: "illicit/violent", min: 0.85, label: "危害を加える方法の指南" },
];

/** 本文の中の文章だけを集める（画像は判定に出さない） */
export function textOf(value: unknown, out: string[] = []): string {
  if (typeof value === "string") {
    if (value && !value.startsWith("data:")) out.push(value);
  } else if (Array.isArray(value)) for (const v of value) textOf(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) textOf(v, out);
  return out.join("\n").slice(0, 20000);
}

/** 止める理由（利用者に見せる言葉）を返す。問題なし・判定できないときは null */
export async function screen(apiKey: string, text: string): Promise<string | null> {
  if (!text.trim()) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "omni-moderation-latest", input: text }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error("status " + res.status);
    const result = (await res.json())?.results?.[0];
    const flags: Record<string, boolean> = result?.categories ?? {};
    const scores: Record<string, number> = result?.category_scores ?? {};
    const hit = RULES.find((r) => (r.flag && flags[r.key]) || (r.min !== undefined && (scores[r.key] ?? 0) >= r.min));
    return hit ? hit.label : null;
  } catch (error) {
    // 中身は記録しない。理由だけ
    console.error("[character-workshop] moderation unavailable:", error instanceof Error ? error.message : "error");
    return null;
  }
}
