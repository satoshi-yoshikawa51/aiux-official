import {button,icon} from './components.mjs';
export const roles={
  common:['共通の画風','全体の仕上げや、余白と黒のバランス','白黒の漫画。白を広く残し、黒は要所に。','ベタと手描きの斜線、必要な場所だけにトーン。'],
  character:['キャラクターの画風','顔の省略、髪の描き方、ペンの強弱','表情を整えすぎず、特に目と口にラフさを残す。','短い筆致と自然なかすれ。輪郭を均一に閉じない。'],
  background:['背景の画風','遠近感、線の密度、質感の表現','参考のラフさや省略を保ち、描き込みすぎない。','手描きの線に揺れを残し、遠くは線を減らす。']
};
export function palette(){
  return `<section id="palette" class="layout style-page" hidden>
    <div class="section-heading"><h1 tabindex="-1" id="paintTitle">画風設定</h1><span class="badge" id="paintCount"></span></div>
    <div class="art-row"><span class="small muted" id="apiState" role="status">接続を確認中…</span>${button('接続を確認',{id:'checkKey'})}</div>
    <div class="style-grid"><nav aria-label="画風の種類">
      ${Object.entries(roles).map(([key,[title]])=>`<button class="btn" type="button" data-role="${key}">${icon(key==='common'?'sheet':key==='character'?'pen':'frames')}${title}</button>`).join('')}
    </nav><article class="panel">
      <div class="panel-top"><h2 id="paintName"></h2><label class="paint-check"><input type="checkbox" id="hand">手描きを優先</label></div>
      <div class="panel-body">
        <p class="small muted" id="paintHint"></p>
        <div class="art-row"><h3>参考画像 <span id="refCount" class="small muted"></span></h3>
        ${button('画像を追加',{id:'pickRef'})}<input type="file" hidden id="refFile" accept="image/jpeg,image/png,image/webp" multiple></div>
        <p class="small muted">タッチだけを参考にします。作画に使う1枚を選んでください。</p>
        <div class="thumbs" id="thumbs"></div>
        <div class="art-row">${button('選択画像からAIで初稿を作る',{id:'analyze'})}<span class="small muted" id="aiInfo"></span></div>
        <div class="notice notice--info" id="suggestion" hidden><h3>AIの提案</h3><p id="proposed"></p><div class="actions">${button('設定に反映',{id:'useDraft'})}${button('破棄',{id:'discardDraft',variant:'quiet'})}</div></div>
        <label class="detail">守るべき条件<textarea class="textarea" rows="3" maxlength="1400" id="notes"></textarea></label>
        <label class="detail">タッチ・線・陰影<textarea class="textarea" rows="3" maxlength="1400" id="touch"></textarea></label>
        <p class="small muted">人物・背景それぞれの指定が、共通の画風より優先されます。</p>
      </div>
    </article></div>
    <p class="status" role="status" id="paintStatus"></p>
    <div class="actions actions--end"><span class="small muted" id="paintScope">画風と画像はこのブラウザに保存</span>${button('キャンセル',{id:'leavePaint',variant:'quiet'})}${button('保存して戻る',{id:'savePaint',variant:'primary'})}</div>
    <dialog class="full-art" id="refZoom"><img alt="参考画像の拡大表示" id="zoomImage"><form method="dialog"><button aria-label="閉じる">×</button></form></dialog>
  </section>`;
}
export function comic(){
 return `<section id="comic" class="comic panel" hidden>
    <div class="panel-top"><h3>${icon('frames')} 4コマを作画</h3><a class="btn" href="#style">画風設定</a></div>
    <div class="panel-body">
      <p id="styleSummary" class="small muted"></p>
      <div class="scene-grid">${[['起','どんな場面かが分かる'],['承','その場面で話が進む'],['転','何かが起こる'],['結','この人らしい意外な結末']].map(([name,hint],i)=>`<label>${i+1}コマ目 ${name} <span class="small muted">${hint}</span><textarea class="textarea" rows="5" maxlength="1800" id="frame${i+1}"></textarea></label>`).join('')}</div>
      <p class="small muted">「 」で囲んだ文はセリフの吹き出しに、【 】で囲んだ文は四角い説明枠になります。それ以外は絵で表します。</p>
      <div class="actions">${button('AIに別の脚本を書いてもらう',{id:'rescript'})}</div>
      <p class="status" role="status" id="scriptStatus"></p>
      <div class="art-row"><label class="detail look">主人公の外見・服装（任意）<input class="textarea" id="look" maxlength="500" placeholder="例：切れ長の目、黒い短髪、着崩したスーツ"></label>
        <input hidden type="file" id="modelFile" accept="image/jpeg,image/png,image/webp"><img id="modelThumb" alt="主人公の資料" hidden>
        ${button('人物資料を追加',{id:'pickModel'})}${button('外す',{id:'clearModel',hidden:true})}</div>
      <div class="art-row"><label class="paint-check"><input type="checkbox" id="dialogue" checked>セリフと説明を入れる</label></div>
      <p class="small muted">起承転結の4コマを、縦に並べた1枚の画像にします。作画ごとにAPI利用料がかかります。</p>
      <div class="actions">${button('4コマを描く',{id:'draw',variant:'primary'})}${button('作画を中止',{id:'abortDraw',variant:'danger',hidden:true})}</div>
      <p class="status" role="status" id="drawStatus"></p>
      <div id="comicOutput" hidden><img id="comicImage" alt="人物シートから作画した4コマ漫画"><div class="actions"><a class="btn" id="saveComic" download="キャラクター工房_4コマ.png">PNGを保存</a>${button('同じ脚本でもう一度描く',{id:'drawAgain'})}${button('AIに別の脚本を書いてもらう',{id:'rescriptBelow'})}${button('画像を削除',{id:'deleteComic',variant:'quiet'})}</div><p class="small muted">絵だけ変えたいときは「同じ脚本でもう一度描く」。話そのものを変えたいときは「AIに別の脚本を書いてもらう」を押し、新しい脚本で描き直します。脚本は上の4つの欄で、手で直すこともできます。</p></div>
    </div>
  </section>`;
}
