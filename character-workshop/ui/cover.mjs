export function kazueCover(){
 const tip="ドラッグまたは左右キーで回転、スペースで一時停止、Homeで最初の向きに戻ります。";
 return `<div id="kazueSlot" class="kazue-slot">
   <div class="kazue-stage" id="kazueStage">
    <img alt="" aria-hidden="true" class="kazue-poster" src="./assets/kazue-front.png" width="840" height="560">
    <canvas id="kazueCanvas" tabindex="0" role="img" aria-label="青い粒子で描いた剣士カズエの3Dモデル。左胸の赤い粒子が脈打ちます。${tip}" title="ドラッグで回転"></canvas>
    <div class="kazue-controls">
      <button id="pauseArt" type="button" aria-label="回転を一時停止">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path class="stop-icon" d="M5 3h3v14H5zM12 3h3v14h-3z"/><path class="play-icon" d="M5 2l12 8-12 8z"/></svg>
      </button>
      <button type="button" id="showArt" aria-label="カズエの全身を拡大" aria-haspopup="dialog">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path class="open-icon" d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/><path class="close-icon" d="M3 3l14 14M17 3 3 17"/>
        </svg>
      </button>
    </div>
   </div>
 </div>
 <dialog id="fullArt" class="full-art" aria-label="カズエの全身モデル"></dialog>`;
}
