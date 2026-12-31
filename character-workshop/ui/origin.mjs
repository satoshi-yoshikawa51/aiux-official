import {button,icon} from './components.mjs';
export const profileLabels={name:'名前',age:'年齢',gender:'性別',world:'時代・世界観',job:'職業・立場',role:'物語での役割',look:'外見の特徴',nature:'性格のイメージ',skill:'特技・能力',past:'生い立ち',secret:'抱えている秘密',fixed:'変えたくない設定'};
const examples=['清十郎','24歳','男性','幕末の京都','浪人','主人公のライバル','長い髪、切れ長の目','傲慢だが臆病','剣術の天才','商家の末っ子','実戦の前は必ず吐く','人を殺した経験がない'];
export function modes(){
 return `<div class="paths" role="group" aria-label="作り方">
 ${[['seed','pen','新しいキャラクターを作る'],['saved','sheet','保存したキャラを深掘り・修正']].map(([key,glyph,title])=>`<button type="button" class="btn" data-path="${key}" aria-pressed="${key==='seed'}">${icon(glyph,20)}${title}</button>`).join('')}
 </div>`;
}
export function origin(){
 return `<section class="panel origin" id="origin" hidden>
  <div class="panel-top"><h2 tabindex="-1" id="originTitle">はじめに</h2><span class="small muted" id="seedSaved">このブラウザに自動保存</span></div>
  <div class="panel-body"><fieldset id="seedInputs">${modes()}
    <div id="savedBox" hidden>
      <div class="seed-row picked"><strong id="pickedName"></strong>${button('別のキャラを選ぶ',{id:'pickOther',hidden:true})}</div>
      <div id="picker"><p class="seed-text">どのキャラクターにしますか？</p>
        <p class="small muted" id="pickHint" role="status"></p><div class="pick-list" id="pickList"></div></div>
      <div id="savedPlan" hidden>
        <div class="paths" role="group" aria-label="やりたいこと">
          <button type="button" class="btn" data-kind="deepen">${icon('scene',20)}もっと深掘りする</button>
          <button type="button" class="btn" data-kind="revise">${icon('pen',20)}修正する</button>
        </div>
        <label class="seed-text"><span id="focusTitle"></span>
        <textarea id="focus" class="textarea" rows="3" maxlength="500"></textarea></label>
        <p class="small muted" id="focusNote"></p>
      </div>
    </div>
    <div id="seedBody">
      <label class="seed-text"><span id="ideaTitle">ざっくり、どんなキャラクターをイメージしているか教えてください</span>
      <textarea id="idea" class="textarea" rows="3" maxlength="12000" placeholder="例：幕末の剣士。剣の腕は誰にも負けないが、実は人一倍怖がり。"></textarea></label>
      <div id="sourceFiles" hidden><input id="sourceFile" hidden type="file" multiple accept=".txt,.md,image/png,image/jpeg,image/webp">
        ${button('設定文・漫画を読み込む',{id:'importStory'})} <span class="small muted">TXT・MD ／ 画像は4枚まで（PNG・JPEG・WebP）</span>
        <div class="thumbs" id="sourceThumbs"></div></div>
      <div class="seed-row" id="parseRow"><span class="muted small">上の文章から、下の項目をAIが埋めることもできます。</span>${button('AIで項目に整理',{id:'parseSeed'})}</div>
      <div id="seedDetails"><h3 class="fields-title"><span id="fieldsTitle">すでに考えている設定を入力してください</span> <span id="seedCount" class="badge"></span></h3>
        <p class="fields-note">※わからないところは空欄でかまいません</p>
        <div class="seed-fields">${Object.entries(profileLabels).map(([k,label],i)=>`<label class="detail">${label}<span class="small muted" id="parsed-${k}"></span><input class="textarea" maxlength="500" id="seed-${k}" placeholder="例：${examples[i]}"></label>`).join('')}</div>
      </div>
    </div>
    <div class="seed-row seed-bottom"><span class="muted small" id="seedHint"></span><div class="actions">
      ${button('元の作業に戻る',{id:'resumeSeed',hidden:true})}
      ${button('AIなしで始める',{id:'localSeed',hidden:true})}
      ${button('質問を始める',{id:'beginSeed',variant:'primary'})}</div></div>
  </fieldset>
  <p id="seedStatus" class="status" role="status"></p>${button('中止',{id:'cancelSeed',variant:'danger',hidden:true})}</div>
 </section>
 <div class="seed-row seed-current" id="seedCurrent" hidden><strong id="seedSummary"></strong>${button('設定を編集',{id:'changeSeed'})}</div>`;
}
export function review(){
 return `<section id="review" hidden>
  <div id="facts"></div>
  <details id="suggestions" open><summary>設定の提案（空欄・未定の項目） <span id="pendingCount" class="badge"></span></summary>
    <div class="seed-row"><p class="small muted">採用した設定だけが、作画と書き出しに加わります。</p>${button('AIに空欄を提案してもらう',{id:'fillSeed'})}</div>
    <div id="proposalGrid"></div>
    <div class="actions">${button('採用した設定で人物シートと4コマの脚本を更新',{id:'refreshStory',hidden:true})}</div>
  </details>
  <p class="status" id="reviewStatus" role="status"></p>${button('中止',{id:'cancelReview',hidden:true,variant:'danger'})}
 </section>`;
}
