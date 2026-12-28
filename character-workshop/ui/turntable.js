(function kazueTurntable(){
  const byId=id=>document.getElementById(id);
  const stage=byId('kazueStage'),canvas=byId('kazueCanvas'),holder=byId('kazueSlot');
  const dialog=byId('fullArt'),expand=byId('showArt'),pause=byId('pauseArt');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const ctx=canvas.getContext('2d',{alpha:true});
  let worker,paint,live=false,pending=false,token=0,inside=true,dirty=true;
  let paused=reduce.matches,drag=null,angle=.28,clock=0,last=0,buffer;
  const source='./assets/kazue-3d.js';
  // The slot anchors the figure, but the canvas covers the whole hero.
  let viewport;
  function controls(){
    const title=paused?'回転を再生':'回転を一時停止';
    pause.setAttribute('aria-label',title);pause.title=title;
    pause.classList.toggle('play',paused);
    const label=dialog.open?'拡大表示を閉じる':'カズエの全身を拡大';
    expand.title=label;expand.setAttribute('aria-label',label);
    expand.setAttribute('aria-expanded',String(dialog.open));
  }
  function toggle(){paused=!paused;last=0;controls();wake();}
  function wake(){
    if(!live||pending||token||document.hidden||(!inside&&!dialog.open)||(!dirty&&(paused||drag)))return;
    token=requestAnimationFrame(frame);
  }
  function receive(data){
    if(data.length===canvas.width*canvas.height*4){
      ctx.putImageData(new ImageData(data,canvas.width,canvas.height),0,0);
      stage.classList.add('is-live');
    }
    buffer=data.buffer;pending=false;wake();
  }
  function frame(ms){
    token=0;
    if(document.hidden||(!inside&&!dialog.open))return;
    if(!dirty&&last&&ms-last<(paint?55:32)){wake();return;}
    const delta=last?Math.min(.09,(ms-last)/1000):0;
    last=ms;
    if(!paused&&!drag){
      clock+=delta;
      // A full uninterrupted orbit takes 42 seconds. Linger at the face.
      angle-=Math.min(1,clock/3)*delta*(Math.PI*2/42)*(1-.35*Math.cos(angle-.2))/Math.sqrt(1-.35*.35);
    }
    if(dirty){
      const r=canvas.getBoundingClientRect();
      if(!r.height||!r.width)return;
      const slot=holder.getBoundingClientRect();
      viewport=dialog.open?null:{
        x:(slot.left-r.left+slot.width/2)/r.width,
        y:(slot.top-r.top+slot.height/2)/r.height,
        width:slot.width/r.width,height:slot.height/r.height,
        stacked:matchMedia('(max-width:760px)').matches
      };
      const factor=Math.min(2,devicePixelRatio*1.32,(dialog.open?1050:610)/r.height,Math.sqrt((dialog.open?1000000:780000)/(r.height*r.width)));
      const width=Math.round(r.width*factor),height=Math.round(r.height*factor);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    }
    dirty=false;pending=true;
    const data={width:canvas.width,height:canvas.height,yaw:angle,time:clock,full:dialog.open,buffer,viewport};
    if(worker)worker.postMessage(data,buffer?[buffer]:[]);
    else receive(paint(data));
  }
  function redraw(){dirty=true;last=0;wake();}
  function fallback(){
    worker?.terminate();worker=null;pending=false;live=false;buffer=null;
    const script=document.createElement('script');script.src=source;
    script.onload=()=>{paint=window.kazueRenderer();live=true;redraw();};
    document.head.append(script);
  }
  pause.onclick=toggle;
  reduce.onchange=()=>{paused=reduce.matches;controls();redraw();};
  expand.onclick=()=>{
    if(dialog.open){dialog.close();return;}
    dialog.append(stage);dialog.showModal();controls();redraw();canvas.focus({preventScroll:true});
  };
  dialog.onclose=()=>{
    holder.append(stage);controls();redraw();expand.focus({preventScroll:true});
  };
  dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,angle};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    angle=drag.angle+(e.clientX-drag.x)*Math.PI*2/Math.max(265,(dialog.open?canvas:holder).clientWidth*.82);redraw();
  };
  canvas.onlostpointercapture=()=>{drag=null;redraw();};
  canvas.onkeydown=e=>{
    if(e.key===' '){e.preventDefault();toggle();return;}
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home')clock=0;
    angle=e.key==='Home'?.28:angle+(e.key==='ArrowLeft'?-1:1)*Math.PI/12;
    paused=true;controls();redraw();
  };
  const resize=new ResizeObserver(redraw);
  resize.observe(canvas);resize.observe(holder);
  new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;redraw();}).observe(canvas);
  document.addEventListener('visibilitychange',redraw);
  controls();
  try{
    worker=new Worker(source);
    worker.onmessage=e=>receive(e.data);worker.onerror=fallback;
    live=true;wake();
  }catch{fallback();}
})();
