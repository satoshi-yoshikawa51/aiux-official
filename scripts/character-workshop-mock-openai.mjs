/* キャラクター工房のテスト専用。`node --import` で読み込むと、OpenAI宛ての通信だけを
   偽物に差し替える（本物のキーも課金も要らない）。呼ばれた回数は CW_MOCK_LOG の
   ファイルに1行ずつ残すので、「上限を超えたら送っていない」ことを外から確かめられる。
   本番には読み込まれない。scripts/character-workshop-test.mjs だけが使う。 */
import { appendFileSync } from "node:fs";

const real = globalThis.fetch;
const pngBytes = Number(process.env.CW_MOCK_PNG_BYTES ?? 2000);

globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.startsWith("https://api.openai.com/")) return real(input, init);
  if (url.includes("/moderations")) {
    // 内容チェックの偽物。本文に目印があれば「未成年に関わる性的な内容」として返す。呼び出しの回数には数えない
    const bad = String(init?.body ?? "").includes("MOCK_FLAG");
    return Response.json({ results: [{ flagged: bad, categories: { "sexual/minors": bad }, category_scores: { "sexual/minors": bad ? 0.9 : 0 } }] });
  }
  if (process.env.CW_MOCK_LOG) appendFileSync(process.env.CW_MOCK_LOG, url + "\n");
  if (url.includes("/images/")) {
    // PNGの署名で始まる、指定した大きさのダミー
    const bytes = Buffer.alloc(pngBytes, 7);
    Buffer.from("89504e470d0a1a0a", "hex").copy(bytes);
    return Response.json({ data: [{ b64_json: bytes.toString("base64") }] });
  }
  if (url.includes("/models/")) return Response.json({ id: "mock" });
  return Response.json({ status: "failed" });
};
