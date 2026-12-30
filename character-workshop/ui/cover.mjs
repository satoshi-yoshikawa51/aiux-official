export function kazueCover(){
 const tip="ドラッグまたは左右キーで回転、Homeで最初の向きに戻ります。";
 return `<div id="kazueSlot" class="kazue-slot">
   <div class="kazue-stage" id="kazueStage">
    <img alt="" aria-hidden="true" class="kazue-poster" src="./assets/kazue-front.png" width="840" height="560">
    <canvas id="kazueCanvas" tabindex="0" role="img" aria-label="青い粒子で描いた剣士カズエの3Dモデル。左胸の赤い粒子が脈打ちます。${tip}" title="ドラッグで回転"></canvas>
   </div>
 </div>`;
}
