import {kazueCover} from './cover.mjs';
import {origin,review,modes} from './origin.mjs';
import {palette,comic} from './paint.mjs';
import {header,footer,button,badge,notice,frame,icon,choiceCard} from './components.mjs';
const document=(title,body,css,script='')=>`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#282828"><title>${title}｜COMIXAI Studio</title><style>${css}</style></head><body>${body}${script?`<script>${script}</script>`:''}</body></html>`;
export function workshopPage(css,client){return document('キャラクター工房',`${header('work')}${palette()}<main class="layout layout--workshop" id="main">
<section class="hero hero--workshop" aria-label="キャラクター工房">
  <div class="cover-copy">
    <div class="eyebrow">CHARACTER WORKSHOP</div>
    <h1><span>質問に答えて、</span>キャラに命を吹き込む</h1>
  </div>
  ${kazueCover()}
</section>
<p id="connection" class="notice notice--info" role="status" hidden></p>
<div id="legacy" class="notice" hidden>旧版の回答はこのブラウザに残っています。 ${button('旧版の回答を保存',{id:'oldExport'})}</div>
<div class="shelf-bar">
  <button id="currentName" class="btn btn--quiet" type="button" title="一覧の表示名を変更"></button><span class="small muted" id="syncState" role="status"></span>
  ${button('再試行',{id:'retryShelf',hidden:true})}${button('＋ 新しいキャラ',{id:'newFromWork',variant:'quiet'})}
</div>
<dialog class="shelf" id="shelf" aria-labelledby="shelfTitle">
  <div class="panel-top"><h2 id="shelfTitle">キャラ一覧 <span class="badge" id="shelfCount"></span></h2>
  ${button('閉じる',{id:'closeShelf',variant:'quiet'})}</div>
  <div class="panel-body">
    <div class="shelf-tools"><input autofocus type="search" class="textarea" id="findCharacter" placeholder="名前・内容で検索" aria-label="キャラを検索">
    ${button('＋ 新しいキャラ',{id:'newCharacter',variant:'primary'})}</div>
    <p class="small muted">ここに並ぶキャラは、あなただけが見られます。ほかの人には見えません。</p>
    <p id="shelfStatus" role="status" class="small muted"></p>
    <div class="shelf-grid" id="shelfGrid"></div>
  </div>
</dialog>
${origin()}<section id="interview" hidden class="panel interview" aria-label="人物へのインタビュー">
  <div class="panel-top"><span class="section-label">${icon('scene')}<span id="stage">人物へのインタビュー</span></span>
    <div class="progress-row"><span id="progressText">1 / 20</span><progress id="progress" max="20" value="0" aria-label="回答の進捗"></progress></div>
  </div>
  <div class="panel-body"><form id="form">
    <p id="recall" class="notice notice--info" hidden></p>
    <h2 class="question" id="question" tabindex="-1"></h2>
    <fieldset class="choices" id="choices" aria-labelledby="question">
      ${Array.from({length:12},(_,i)=>i).map(i=>choiceCard(i)).join('')}
      ${choiceCard(-1,'自由に書く')}
    </fieldset>
    <div id="freeField" hidden>
      <textarea class="textarea" id="answer" aria-label="自由記述" maxlength="1800" aria-describedby="saveHint" placeholder="この人の行動やセリフを入力してください"></textarea>
    </div>
    <label id="detailField" class="detail" hidden>補足（任意）<input id="detail" class="textarea" maxlength="1200"></label>
    <div class="field-meta"><span id="saveHint">このブラウザに自動保存</span><span id="charCount" hidden>0 / 1,800</span></div>
    <div class="actions actions--end">${button('新しいキャラを作る',{id:'restart',variant:'quiet',hidden:true})}${button('前の回答を編集',{id:'back',variant:'quiet',hidden:true})}${button('AIなしで続ける',{id:'offline',hidden:true})}${button('答えて次へ',{id:'next',variant:'primary',type:'submit',disabled:true})}${button('生成を中止',{id:'cancel',variant:'danger',hidden:true})}</div></form><section id="result" hidden><div class="section-heading"><h2 id="resultTitle" tabindex="-1">人物シート</h2><span class="badge badge--ai" id="source"></span></div>${review()}<div id="portrait"></div>${comic()}<p class="notice" id="keepNote">保存したキャラは、障害やサービスの変更・終了で消えることがあります。大事なキャラは、下のボタンで手元にダウンロードしておいてください。</p><div class="actions">${button('まるごとダウンロード（絵つき）',{id:'exportAll',variant:'primary'})}${button('テキストだけダウンロード',{id:'export'})}${button('最後の回答を編集',{id:'revise'})}${button('新しいキャラを作る',{id:'reset',variant:'quiet'})}</div></section><p class="status" role="status" aria-live="polite" id="status"></p></div></section><section class="notes" id="noteBox" hidden><div class="section-heading"><h2>あなたが決めたこと</h2>${badge('作者の回答','author')}</div><div id="answerLog"></div></section>${footer(true)}</main>`,css,client);}
// The host fills __GATE_BODY__ with the entrance form or the usage notes.
export function gatePage(css,turntable){return document('キャラクター工房',`${header('gate')}<main class="layout layout--workshop" id="main">
<section class="hero hero--workshop" aria-label="キャラクター工房">
  <div class="cover-copy">
    <div class="eyebrow">CHARACTER WORKSHOP</div>
    <h1><span>質問に答えて、</span>キャラに命を吹き込む</h1>
  </div>
  ${kazueCover()}
</section>
<div class="gate">__GATE_BODY__</div>${footer()}</main>`,css,turntable);}
export function designSystemPage(css,turntable){
 const colors=[['Workspace','作業背景','--color-canvas','#282828'],['Panel','操作パネル','--color-surface','#363636'],['Paper','入力欄・原稿','--color-paper','#FFFFFF'],['Ink on paper','白い面の文字','--color-paper-ink','#252525'],['Text','暗い面の文字','--color-ink','#EEEEEE'],['Muted','補足・ラベル','--color-muted','#B7B7B7'],['Accent','主要操作','--color-accent','#536176'],['AI surface','AIの提案','--color-accent-soft','#343C48']];
 return document('デザインガイド',`${header('guide')}<main class="layout" id="main"><section class="hero"><div><p class="eyebrow">COMIXAI DESIGN SYSTEM · v1.1</p><h1>Ink & Voice</h1></div><p>書く人の思考を静かに支え、<br>作者の言葉とAIの提案を、明確に分ける。</p></section><nav class="guide-nav" aria-label="ガイドの項目"><a href="#principles">設計の考え方</a><a href="#colors">色</a><a href="#type">文字と余白</a><a href="#components">共通部品</a><a href="#states">状態</a><a href="#storyboard">3コマ</a></nav><section class="guide-section" id="principles"><h2>創作に集中するためのルール</h2><p>制作画面とこのガイドは、同じ色・文字・部品の定義を使っています。機能が増えても、この基準から組み立てます。</p><div class="spec-grid"><article class="panel specimen"><h3>暗い作業領域と、白い原稿</h3><p>CLIP STUDIO PAINTのように、操作する周囲は黒〜グレー、入力欄と原稿は白。文字色もそれぞれ専用に定義し、読みやすさを保ちます。</p></article><article class="panel specimen"><h3>誰が決めたかを明確に</h3><p>${badge('作者の回答','author')} ${badge('AIの提案','ai')}</p><p>色だけに頼らず、必ず言葉で区別する。AIの補完を確定した人物設定に見せない。</p></article></div></section><section class="guide-section" id="colors"><h2>色</h2><p>周囲は黒とグレーの作業領域。入力欄と3コマの原稿は白くし、書く場所・読む場所を際立たせます。控えめな青灰色を主要操作に使います。</p><div class="swatches">${colors.map(([name,use,token,hex])=>`<div class="swatch"><div class="swatch-color" style="background:var(${token})"></div><div class="swatch-label"><b>${name} · ${hex}</b>${use}</div></div>`).join('')}</div></section><section class="guide-section" id="type"><h2>文字と余白</h2><div class="spec-grid"><div class="panel specimen"><h3>問いかけ · 明朝体 / 22〜30px</h3><p class="question">その人は、まず何をする？</p><h3>本文 · ゴシック体 / 16px</h3><p>ひと言の台詞や小さな仕草にも、それまでの人生がにじむ。</p><p class="small muted">補足・ラベルは14px以上。本文の行間は1.8倍。</p></div><div class="panel specimen"><h3>余白と形</h3><table class="token-table"><tbody><tr><th>基本の余白</th><td>4 / 8 / 12 / 16 / 24 / 32 / 48 / 64px</td></tr><tr><th>入力・ボタンの角丸</th><td>6px</td></tr><tr><th>編集面の角丸</th><td>8px</td></tr><tr><th>操作の高さ</th><td>48px以上</td></tr><tr><th>画面幅</th><td>最大1184px / 900px以下で1列</td></tr></tbody></table></div></div></section><section class="guide-section" id="components"><h2>共通部品</h2><p>以下は表示と操作感の見本です。制作中の回答には影響しません。</p>
<section class="hero hero--workshop"><div class="cover-copy"><h2>扉絵・光の粒で描くカズエ</h2><p>左右にドラッグで回転。青い粒子の奥で心臓が脈打ち、周りに赤い粒が広がります。モデルにフォーカスしてHomeキーで原画の角度に戻ります。</p></div>${kazueCover()}</section><div class="shelf-grid"><article class="shelf-card"><div class="shelf-face">清</div><div><span class="badge badge--success">人物シート完成</span><h3>清十郎</h3><p>幕末の剣士。実は人一倍怖がり。</p></div></article></div>${modes()}<label class="detail">タッチ・線・陰影<textarea class="textarea" rows="3">短い筆致と自然なかすれ。</textarea></label><fieldset class="choices" aria-label="回答カードの見本">${choiceCard(0,'「顔に出てた？」と鏡を見る。','sample')}${choiceCard(1,'隣の子をじゃんけんに誘う。','sample')}${choiceCard(2,'冗談を言って震える手を隠す。','sample')}${choiceCard(3,'送れずにいた一言を書き直す。','sample')}${choiceCard(4,'目を閉じて耳を澄ます。','sample')}${choiceCard(5,'黙って袖を寄せる。','sample')}${choiceCard(6,'窓に映る全員の顔を見比べる。','sample')}${choiceCard(7,'機械の音を聞き分ける。','sample')}${choiceCard(-1,'自由に書く','sample')}</fieldset><label class="detail">補足（任意）<input class="textarea" placeholder="育った町の名前や時代など"></label><div class="spec-grid"><div class="panel specimen sample-stack"><h3>ボタン · 主操作は一つに絞る</h3><div class="actions">${button('主操作',{id:'samplePrimary',variant:'primary'})}${button('補助操作',{id:'sampleSecondary'})}${button('控えめな操作',{id:'sampleQuiet',variant:'quiet'})}</div><p class="status" id="sampleStatus" role="status">ボタンを押すと、この場所に結果を表示します。</p><div class="actions">${button('入力を待っています',{disabled:true})}${button('作成中…',{variant:'primary',disabled:true})}</div></div><div class="panel specimen"><div class="field-head"><label for="sampleAnswer">入力欄の見本</label>${badge('作者の回答','author')}</div><textarea id="sampleAnswer" class="textarea" maxlength="1800" placeholder="自由に入力して、フォーカスや行間を確認できます。"></textarea><p class="small muted">この見本の入力は保存されません。</p></div></div></section><section class="guide-section" id="states"><h2>状態を、言葉で伝える</h2><div class="spec-grid"><div class="panel specimen"><h3>接続とエラーの見本</h3>${notice('AI接続の設定が必要です。回答は保存できます。',{kind:'warning'})}${notice('通信できませんでした。回答を保持しています。もう一度お試しください。',{kind:'error'})}<span class="badge badge--success">保存済み</span></div><div class="panel specimen"><h3>生成中の見本</h3><p class="small muted">回答に合わせて次の問いを考えています…</p><div class="actions"><button class="btn btn--primary btn--busy" disabled>作成中…</button>${button('生成を中止',{id:'sampleCancel',variant:'danger'})}</div><p class="status" id="sampleCancelStatus" role="status">待機中も中止する方法を見せます。</p></div></div></section><section class="guide-section" id="storyboard"><div class="section-heading"><h2>人物が見える3コマ</h2>${badge('表示見本')}</div><p class="guide-caption">表示確認用の固定サンプルです。この画面でAI生成した結果ではありません。PCでは横に、スマートフォンでは縦に並びます。</p><div class="scene-grid">${frame('停止したエレベーター。男は震える手をポケットに入れ、泣きそうな子どもの前にしゃがむ。',1)}${frame('「勝ったら、お願いひとつな」\n男が片手を出す。子どもは、ためらいながらグーを握る。',2)}${frame('負けた男の手を、子どもがつかむ。\n「じゃあ、ここにいて」\n男は黙ってうなずく。',3)}</div></section><section class="panel specimen guide-section"><h2>これからも、このルールから。</h2><p>色・文字・余白は共通の定義、画面は共通の部品で構成します。新しい機能を加えるときも、作者の回答・AIの提案・待機・エラーの区別を保ちます。</p><div class="actions"><a class="btn btn--primary" href="./">制作画面に戻る</a></div></section>${footer()}</main>`,css,turntable+'\n'+`for(const id of ['samplePrimary','sampleSecondary','sampleQuiet'])document.getElementById(id).onclick=()=>{document.getElementById('sampleStatus').textContent='「'+document.getElementById(id).textContent+'」の操作を確認しました。';};document.getElementById('sampleCancel').onclick=()=>{document.getElementById('sampleCancelStatus').textContent='中止したときも、入力内容を残します（表示見本）。';};`);
}
