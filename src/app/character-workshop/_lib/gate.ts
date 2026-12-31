/* ============================================================
   キャラクター工房｜入口・利用案内・ログアウト後の画面。

   見た目の枠（ヘッダー、青い粒子のカズエ、フッター）はキットの gatePage が持つ。
   ここは、その中に差し込む本文だけを組み立てる。クラス名はキットの
   ui/components.css のもの。本体サイトのデザイントークンは使わない
   （工房は黒とグレーの制作画面で、本体とは別の見た目）。
   ============================================================ */
import { gateHtml } from "../../../../character-workshop/dist/server/index.js";
import type { Config } from "./config";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const OG_TITLE = "キャラクター工房｜AIの質問に答えて、キャラクターに命を宿す";
const OG_TEXT = "AIの質問に答えていくと、キャラクターの人物シートができあがり、4コマ漫画まで描けるツールです。";
const OG_IMAGE = "https://comixai.dev/og/character-workshop-v2.png";

/**
 * URLをXやnoteに貼ったときに出るカード（OGP）。画面はキットが組むので、ここで head に足す。
 * 検索エンジンには出さない設定（noindex）のままで、カードだけを出している
 */
export const SOCIAL = [
  `<meta name="description" content="${OG_TEXT}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="COMIXAI">`,
  `<meta property="og:url" content="https://comixai.dev/character-workshop/">`,
  `<meta property="og:title" content="${OG_TITLE}">`,
  `<meta property="og:description" content="${OG_TEXT}">`,
  `<meta property="og:image" content="${OG_IMAGE}">`,
  `<meta property="og:image:width" content="1200">`,
  `<meta property="og:image:height" content="630">`,
  `<meta name="twitter:card" content="summary_large_image">`,
  `<meta name="twitter:title" content="${OG_TITLE}">`,
  `<meta name="twitter:description" content="${OG_TEXT}">`,
  `<meta name="twitter:image" content="${OG_IMAGE}">`,
].join("");

/**
 * Googleアナリティクス（本体サイトと同じ計測ID）。本番だけに入れる。
 * 送るのは「どのボタンを押したか」「どこまで進んだか」の回数だけ。
 * 入力した文章・選んだ答え・キャラの名前や中身は、一切送らない（GAの規約でも個人の入力値は送れない）。
 * ページのURLも、?以降を落として送る。
 */
const GA_ID = "G-2FVS6MP6GQ";
const GA_ON = process.env.VERCEL_ENV === "production";
/** 押したら数えるボタン（id → イベント名） */
const GA_CLICKS: Record<string, string> = {
  beginSeed: "cw_start", resumeSeed: "cw_resume", next: "cw_answer", offline: "cw_offline",
  fillSeed: "cw_proposal_fill", refreshStory: "cw_sheet_refresh",
  rescript: "cw_rescript", rescriptBelow: "cw_rescript", draw: "cw_draw", drawAgain: "cw_draw",
  exportAll: "cw_download", export: "cw_download", saveComic: "cw_download",
  revise: "cw_revise", reset: "cw_new", newCharacter: "cw_new",
};
export const ANALYTICS = !GA_ON ? "" : `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script><script>(()=>{
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;
gtag('js',new Date());gtag('config','${GA_ID}',{page_location:location.origin+location.pathname,page_title:'キャラクター工房'});
const send=(n,p)=>{try{gtag('event',n,p||{})}catch{}};
const map=${JSON.stringify(GA_CLICKS)};let step=0;
const label={'採用':'cw_proposal_adopt','チャットで修正':'cw_chat_open','AIに送る':'cw_chat_send','別案を出す':'cw_proposal_again','見送る':'cw_proposal_skip'};
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('button,a');if(!b||b.disabled)return;
  const n=map[b.id];
  if(n)return send(n,n==='cw_answer'?{step:++step}:n==='cw_download'?{kind:b.id==='exportAll'?'all':b.id==='export'?'text':'image'}:{});
  if(b.closest('#proposalGrid')){const k=label[(b.textContent||'').trim()];if(k)send(k);}
},true);
document.addEventListener('submit',e=>{if(e.target.matches&&e.target.matches('form[action$="enter"]'))send('cw_enter')},true);
// 人物シートができた・4コマが描けた、は画面に出た瞬間を1回ずつ数える
addEventListener('DOMContentLoaded',()=>{
  for(const [id,n] of [['result','cw_sheet_done'],['comicOutput','cw_draw_done']]){
    const el=document.getElementById(id);if(!el)continue;let was=el.hidden;
    new MutationObserver(()=>{if(was&&!el.hidden)send(n);was=el.hidden}).observe(el,{attributes:true,attributeFilter:['hidden']});
  }
});
})()</script>`;

export function page(body: string, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(gateHtml.replace("</head>", () => `${SOCIAL}${ANALYTICS}</head>`).replace("__GATE_BODY__", () => body), {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      // no-referrer にすると、フォーム送信の Origin が "null" になって自分の入口で弾かれる。
      // 同じサイト内にだけ送り、外へのリンクには何も付けない
      "Referrer-Policy": "same-origin",
      "X-Robots-Tag": "noindex",
      ...headers,
    },
  });
}

/** 利用にあたっての約束ごと。入口と「利用について」の両方に出す */
function notes(cfg: Config): string {
  const { text, image } = cfg.limits;
  return `<section class="panel"><div class="panel-body">
<h2>利用について</h2>
<ul>
  <li>入力した文章と参考画像は、質問・人物シート・作画をつくるために <strong>OpenAI のAPI</strong> へ送られます。個人情報や、外に出せない資料は入れないでください。</li>
  <li>つくったキャラは、このサイトの非公開の保存先に置かれ、<strong>あなたのアカウントからだけ</strong>開けます。運営が中身を公開したり、宣伝に使ったりすることはありません。</li>
  <li><strong>つくったキャラは、消えることがあります。</strong>障害や、サービスの変更・終了のときに、保存したデータを残せるとは約束できません。大事なキャラは、人物シートの下の「まるごとダウンロード」で手元に保存してください。</li>
  <li><strong>いまは無料で公開しています。</strong>今後、有料にする可能性があります。その場合は事前にお知らせし、自動で料金がかかることはありません（支払いの情報もお預かりしていません）。</li>
  <li>使い勝手を良くするため、<strong>Googleアナリティクス</strong>で「どのボタンが押されたか」「どこまで進んだか」の回数を数えています。入力した文章やキャラの中身は、送っていません。</li>
  <li>書きかけの下書きと画像は、お使いのブラウザにも残ります。共用のパソコンでは、使い終わったらログアウトして「この端末のデータを消す」を押してください。</li>
  <li><strong>作れない内容があります。</strong>性的な内容（とくに未成年に関わるもの）、実在の人物を傷つける内容、特定の人々への憎しみや危害をあおる内容、違法行為の手引きは作れません。入力は送る前に自動で確かめ、当たるものは止めます。繰り返される場合は、利用を止めることがあります。</li>
  <li>参考画像は、自分で描いたものか、使ってよいと確認できたものだけにしてください。</li>
  <li>生成された文章と絵はAIによるものです。そのまま発表する前に、内容と権利をご自身で確かめてください。</li>
</ul>
<h2>1日に使える回数</h2>
<table><tbody>
  <tr><th>AIとのやり取り（質問・人物シート）</th><td>${text.userDay}回まで</td></tr>
  <tr><th>脚本の書き直し・設定の提案・チャットでの修正</th><td>${cfg.limits.scriptUserDay}回まで</td></tr>
  <tr><th>作画（4コマ1ページ）</th><td>${image.userDay}回まで</td></tr>
  <tr><th>保存できるキャラ</th><td>${cfg.limits.characters}人まで</td></tr>
</tbody></table>
<p>回数は日本時間の0時に戻ります。利用が集中した日は、全体の上限で早めに止まることがあります。運営の費用でまかなっているため、ご理解ください。</p>
</div></section>`;
}

/** 未ログインの入口 */
export function gateBody(cfg: Config, message = ""): string {
  const alert = message ? `<p class="notice notice--warning" role="alert">${esc(message)}</p>` : "";
  if (!cfg.secret || cfg.access === "closed") {
    // 運営者のコードだけは通す（準備中でも自分で確認できるように）
    return `${alert}<section class="panel"><div class="panel-body">
<h2>ただいま準備中です</h2>
<p>キャラクター工房は公開の準備をしています。もうしばらくお待ちください。</p>
${cfg.secret && cfg.adminCodes.length ? `<details><summary>運営者の方</summary>${form(cfg, "invite")}</details>` : ""}
</div></section>`;
  }
  const lead =
    cfg.access === "invite"
      ? `<h2>招待コードを入力してください</h2><p>いまは招待制のテスト公開です。受け取ったコードを入れると、あなた専用の工房が開きます。${cfg.sharedCodes.length ? "つくったキャラは、このブラウザから続きを開けます。" : "同じコードなら、別の端末でも続きから使えます。"}</p>`
      : `<h2>工房に入る</h2><p>登録は要りません。「はじめる」を押すと、このブラウザ専用の工房が開きます。</p>`;
  return `${alert}<section class="panel"><div class="panel-body">${lead}${form(cfg, cfg.access)}</div></section>${notes(cfg)}`;
}

function form(cfg: Config, mode: "invite" | "open"): string {
  const code = `<label class="detail">招待コード<input class="textarea" name="code" type="password" autocomplete="off" maxlength="100"${mode === "invite" ? " required" : ""}></label>`;
  return `<form method="post" action="./enter">
${mode === "invite" ? code : ""}
<label class="agree"><input type="checkbox" name="agree" value="yes" required><span>下の「利用について」を読み、同意します。</span></label>
<div class="actions"><button class="btn btn--primary" type="submit">${mode === "invite" ? "工房に入る" : "はじめる"}</button></div>
${mode === "open" && (cfg.inviteCodes.length || cfg.adminCodes.length || cfg.sharedCodes.length) ? `<details><summary>招待コードをお持ちの方</summary>${code}</details>` : ""}
</form>`;
}

/** ブラウザに残った、そのアカウントの下書きと画像DBを消すスクリプト */
function wipeScript(scope: string, auto: boolean): string {
  return `<script>(()=>{const s=${JSON.stringify(scope)};const wipe=()=>{try{const k='comixai-character-workshop-v1:'+s;localStorage.removeItem(k);localStorage.removeItem(k+'-previous');indexedDB.deleteDatabase('comixai-paint-v1:'+s);}catch{}const n=document.getElementById('wiped');if(n)n.hidden=false;const b=document.getElementById('wipe');if(b)b.hidden=true;};const b=document.getElementById('wipe');if(b)b.onclick=wipe;${auto ? "wipe();" : ""}})()</script>`;
}

/** ログイン中に開く「利用について」。今日の残り回数と、データの消し方 */
export function aboutBody(cfg: Config, used: { text: number; image: number }): string {
  const left = (limit: number, n: number) => Math.max(0, limit - n);
  return `<section class="panel"><div class="panel-body">
<h2>今日の残り</h2>
<table><tbody>
  <tr><th>AIとのやり取り</th><td>あと ${left(cfg.limits.text.userDay, used.text)}回</td></tr>
  <tr><th>作画</th><td>あと ${left(cfg.limits.image.userDay, used.image)}回</td></tr>
</tbody></table>
<div class="actions"><a class="btn btn--primary" href="./">工房に戻る</a></div>
</div></section>
${notes(cfg)}
<section class="panel"><div class="panel-body">
<h2>データを消す</h2>
<p>サーバーに保存したあなたのキャラ（文章と画像）を、すべて消します。元には戻せません。</p>
<form method="post" action="./erase" onsubmit="return confirm('保存したキャラをすべて消します。元には戻せません。よろしいですか？')">
<div class="actions"><button class="btn btn--danger" type="submit">保存したキャラをすべて消す</button></div>
</form>
</div></section>`;
}

export function leftBody(scope: string, erased: boolean): string {
  return `<section class="panel"><div class="panel-body">
<h2>${erased ? "保存したキャラを消しました" : "ログアウトしました"}</h2>
<p>${erased ? "サーバーと、この端末に残っていた下書き・画像を消しました。" : "この端末のブラウザには、書きかけの下書きと画像が残っています。共用のパソコンなら、ここで消しておいてください。"}</p>
<p id="wiped" class="notice notice--info" role="status" hidden>この端末のデータを消しました。</p>
<div class="actions">${erased ? "" : `<button class="btn" id="wipe" type="button">この端末のデータを消す</button>`}<a class="btn btn--primary" href="./">${erased ? "工房に戻る" : "入口に戻る"}</a></div>
</div></section>${wipeScript(scope, erased)}`;
}
