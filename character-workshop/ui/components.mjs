// Shared markup. CSS classes are defined once in components.css.
export const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function icon(name,size=18){const shapes={shelf:'<rect x="2" y="2" width="7" height="7" rx="1"/><rect x="11" y="2" width="7" height="7" rx="1"/><rect x="2" y="11" width="7" height="7" rx="1"/><rect x="11" y="11" width="7" height="7" rx="1"/>',pen:'<path d="m4 16 1-5L15 1l4 4L9 15zM12 4l4 4M4 16l5-1"/>',sheet:'<rect x="4" y="2" width="12" height="16" rx="2"/><path d="M7 7h6M7 11h6M7 15h4"/>',frames:'<rect x="2" y="3" width="16" height="14" rx="1"/><path d="M7 3v14M13 3v14"/>',lock:'<rect x="4" y="9" width="12" height="9" rx="2"/><path d="M7 9V6a3 3 0 0 1 6 0v3M10 12v3"/>',scene:'<rect x="3" y="2" width="14" height="16" rx="1"/><path d="M10 6v12M7 4h6M5 6h10"/>'};return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${shapes[name]||shapes.sheet}</svg>`;}
export function button(label,{id='',variant='',type='button',disabled=false,hidden=false}={}){return `<button ${id?`id="${escape(id)}"`:''} class="btn ${variant?`btn--${variant}`:''}" type="${type}" ${disabled?'disabled':''} ${hidden?'hidden':''}>${escape(label)}</button>`;}
export function badge(label,kind=''){return `<span class="badge ${kind?'badge--'+kind:''}">${escape(label)}</span>`;}
export function notice(message,{id='',kind='info'}={}){return `<p ${id?`id="${escape(id)}"`:''} class="notice notice--${kind}" role="status">${escape(message)}</p>`;}
export function frame(text,index){return `<article class="frame"><strong>${index}コマ目</strong><p>${escape(text)}</p></article>`;}
const wordmark='CO<span class="brand-mix">MIX</span>AI';
export function header(active){return `<a class="skip-link" href="#main">本文へ移動</a>
<header class="shell-header"><div class="header-inner">
  <a class="brand" href="./" aria-label="COMIXAI Studio キャラクター工房">
    <span class="brand-type">${wordmark}</span><span class="brand-name">キャラクター工房</span>
  </a>
  ${active==='gate'?'<a href="/">comixai.dev へ戻る</a>':active==='guide'?'<a href="./">制作に戻る</a>':`<div class="work-tools"><button class="btn" id="openShelf" type="button" aria-haspopup="dialog">${icon('shelf')}キャラ一覧</button><a class="btn style-link" href="#style">画風設定</a></div>` }
  ${active==='gate'?'':`<span class="private-label">${icon('lock',16)}自分だけの工房</span>`}
</div></header>`;}
export function footer(account=false){return `<footer class="footer"><span><strong class="brand-type">${wordmark}</strong> Studio · キャラクター工房</span>${account?`<span class="footer-links"><a href="./about">利用について</a><form method="post" action="./leave"><button class="btn btn--quiet" type="submit">ログアウト</button></form></span>`:''}</footer>`;}
export function choiceCard(index, text='', name='choice'){
  const custom=index===-1;
  return `<label class="choice-card${custom?' choice-card--custom':''}">
    <input type="radio" name="${escape(name)}" value="${index}">
    <span class="choice-key" aria-hidden="true">${custom?icon('pen'):String.fromCharCode(65+index)}</span>
    <span class="choice-text">${escape(text)}</span>
  </label>`;
}
