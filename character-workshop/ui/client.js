(function workshopClient() {
  /* INTERVIEW */
  const $ = id => document.getElementById(id);
  const storageKey = 'comixai-character-workshop-v1:__WORKSHOP_ACCOUNT__';
  const fresh = () => ({version:2,setup:blankSeed(),detail:"",history:[], question:first, options:opening, choice:null, draft:'', portrait:null});
  /* ORIGIN */
  let state, busy=false, notice='', canSave=true, controller=null;
  try { state = JSON.parse(localStorage.getItem(storageKey)); } catch { state=null; }
  if(!state || !Array.isArray(state.history) || typeof state.question !== 'string') state=fresh();
  const archiveKey=storageKey+'-previous';
  let legacy=null,failed=false;
  try{legacy=JSON.parse(localStorage.getItem(archiveKey));}catch{}
  if(state.version!==2){
    if(state.history.length||state.portrait||state.draft||state.choice!=null){
      legacy=state;
      try{localStorage.setItem(archiveKey,JSON.stringify(legacy));}catch{canSave=false;}
    }
    state=fresh();
  }
  if(!state.setup&&!state.seed&&!state.portrait&&!state.history.length&&!state.draft&&state.choice==null)state.setup=blankSeed();
  $('legacy').hidden=!legacy;
  const radios=Array.from($('choices').querySelectorAll('input'));
  function answerValue() {
    if(state.choice===-1)return state.draft.trim();
    const card=state.options[state.choice];
    return card?card+(state.detail.trim()?'\n'+state.detail.trim():''):'';
  }
  function lengthOf(h){return h.length<20?20:20+plan(h).length;}
  function updateControls() {
    const free=state.choice===-1;
    $('freeField').hidden=$('charCount').hidden=!free;
    $('saveHint').textContent=canSave?'このブラウザに自動保存':'保存できません。ブラウザの設定を確認してください。';
    $('charCount').textContent=state.draft.length.toLocaleString()+' / 1,800';
    $('next').disabled=busy||!answerValue();
    $('detailField').hidden=free||state.choice==null;
    $('detail').disabled=busy;
    $('offline').hidden=busy||!failed||!!state.revisit;
    $('offline').disabled=!answerValue();
  }
  function localDraft(data=state,required=false) {
    try { localStorage.setItem(storageKey, JSON.stringify(data));canSave=true; }
    catch(e) { canSave=false;if(required)throw e; }
  }
  function element(tag, value) {
    const el=document.createElement(tag); el.textContent=value; return el;
  }
  function traits(p){
    if(p.publicFace)return Object.entries(sheetLabels).map(([k,label])=>[label,p[k]]);
    const rows=[['行動の芯（仮説）',p.portrait],['何を守り、何を手放すか',p.tension],['相手に見せる顔',p.voice]];
    if(p.contrast)rows.push([p.written?'記憶と余韻':'別の読み方',p.contrast]);
    return rows;
  }
  function portraitSections(p) {
    return [...traits(p),['魅力が伝わる4コマ',Array.isArray(p.scene)?p.scene.map((s,i)=>(i+1)+'コマ目'+(p.scene.length===4?'（'+'起承転結'[i]+'）':'')+'\n'+s).join('\n\n'):p.scene],['次に描いてみたい場面',p.open]];
  }
  function render() {
    const done=!!state.portrait, n=state.history.length;
    $('origin').hidden=!isSetup();$('interview').hidden=$('seedCurrent').hidden=isSetup();
    if(isSetup()){
      $('noteBox').hidden=true;showSetup();return;
    }
    $('changeSeed').disabled=busy;
    $('seedSummary').textContent=state.guided?excerpt([state.seed.facts.name,state.seed.facts.world,state.seed.facts.job,state.seed.idea].filter(Boolean).join(' ・ ')||'設定から作ったキャラ'):'質問から作ったキャラ';
    $('form').hidden=done; $('result').hidden=!done;
    $('status').textContent=notice;
    $('status').className='status'+(!busy&&notice?' status--error':'');
    const rv=state.revisit,total=rv?rv.base+rv.total:state.guided?state.total:lengthOf(state.history),current=done||state.guided?null:nextScene(state.history);
    $('stage').textContent=done?'人物シート':n>=20?'追加質問':phases[Math.min(5,Math.floor(n/3))];
    $('progressText').textContent=done?n+'問 完了':n<20?(n+1)+' / 20 ＋ 追加3〜8問':(n-19)+' / '+(total-20);
    $('progress').max=n<20?20:total-20;
    $('progress').value=n<20?n:n-20;
    if(state.guided){
      $('stage').textContent=done?'人物シート':state.topic||'人物を深掘り';
      $('progressText').textContent=done?n+'問 完了':(n+1)+' / '+total;
      $('progress').max=total;$('progress').value=n;
    }
    if(rv&&!done){
      $('stage').textContent=(rv.kind==='revise'?'修正':'深掘り')+(state.topic?' ・ '+state.topic:'');
      $('progressText').textContent=(n-rv.base+1)+' / '+rv.total;
      $('progress').max=rv.total;$('progress').value=n-rv.base;
    }
    $('recall').hidden=!current?.recall||state.ai;
    $('recall').textContent=current?.recall?'第'+current.recall+'問の回答：'+excerpt(state.history[current.recall-1].a):'';
    $('detail').placeholder=current?.hint||'この人ならではの理由や、具体的な言葉など';
    $('detail').value=state.detail;
    $('question').textContent=state.question;
    $('choices').disabled=busy;
    for(const input of radios){
      const i=Number(input.value);
      input.checked=state.choice===i;
      if(i<0)continue;
      const card=input.closest('label');
      card.hidden=!state.options[i];
      card.querySelector('.choice-text').textContent=state.options[i]||'';
    }
    if($('answer').value!==state.draft) $('answer').value=state.draft;
    $('cancel').hidden=!busy; $('answer').disabled=busy;
    updateControls();
    $('next').classList.toggle('btn--busy',busy);
    $('next').textContent=busy?'作成中…':n+1===total&&(state.guided||n>=20)?(rv?'人物シートを更新する':'人物シートを作る'):'答えて次へ';
    $('restart').hidden=done||busy||!n;
    $('back').hidden=!n || done; $('back').disabled=busy;
    $('answerLog').replaceChildren();
    for(const row of state.history) {
      const entry=document.createElement('details');entry.className='record';
      entry.append(element('summary',row.q),element('p',row.a)); $('answerLog').append(entry);
    }
    $('noteBox').hidden=!n;
    setupComic(done?state.portrait:null);
    if(done) {
      paintReview();
      $('portrait').replaceChildren();
      const p=state.portrait;
      $('source').textContent=p.written?'回答から組み立てた案':'AIの提案';
      const grid=element('div','');grid.className='portrait-grid';
      for(const [i,[label,value]] of traits(p).entries()){
        const block=element('section','');block.className='portrait-block'+(i===0?' portrait-block--lead':i===(p.publicFace?8:3)?' portrait-block--wide':'');
        block.append(element('h3',label),element('p',value));grid.append(block);
      }
      $('portrait').append(grid);
      const editable=Array.isArray(p.scene)&&[3,4].includes(p.scene.length);
      if(!editable)$('portrait').append(element('h3','魅力が伝わる4コマ'));
      if(Array.isArray(p.scene)&&!editable){
        const scenes=element('div','');scenes.className='scene-grid';
        p.scene.forEach((text,i)=>{const frame=element('article','');frame.className='frame';frame.append(element('strong',(i+1)+'コマ目'),element('p',text));scenes.append(frame);});
        $('portrait').append(scenes);
      } else if(!Array.isArray(p.scene)){const legacy=element('p',p.scene);legacy.style.whiteSpace='pre-wrap';$('portrait').append(legacy);}
      const open=element('section','');open.className='open-question';open.append(element('h3','次に描いてみたい場面'),element('p',p.open));$('portrait').append(open);
    }
  }
  function changed(){
    notice='';$('status').textContent='';save();updateControls();
  }
  $('choices').addEventListener('change',event=>{
    state.choice=Number(event.target.value);
    changed();
    if(state.choice===-1 && !event.target.matches(':focus-visible')) $('answer').focus();
  });
  $('answer').addEventListener('input',()=>{state.draft=$('answer').value;changed();});
  $('detail').addEventListener('input',()=>{state.detail=$('detail').value;changed();});
  const connection=fetch('./connection',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).then(info=>{
    if(info.configured===false){
      $('connection').textContent='分岐式の質問を使用中（AI未接続）';
      $('connection').hidden=false;
      return false;
    }
    return true;
  }).catch(()=>true);
  function focusStep(){
    if(isSetup())return seedFocus();
    (state.portrait?$('resultTitle'):$('question')).focus({preventScroll:true});
    $('stage').closest('.panel').scrollIntoView({block:'start',behavior:'instant'});
  }
  async function send(forceLocal=false) {
    const answer=answerValue();
    if(busy||!answer)return;
    const {question:q,options,choice,draft,detail,ai}=state;
    const row={q,a:answer,options,choice,draft,detail,ai,topic:state.topic,id:state.guided?null:nextScene(state.history).id};
    const history=[...state.history,row];
    const rv=state.revisit,goal=rv?rv.base+rv.total:state.total;
    const n=history.length, target=state.guided?(n===goal?null:rv?{}:localScene(state.seed,history,goal)):nextScene(history),finish=!target;
    const offline=state.offline||forceLocal;
    const eligible=!offline&&(state.guided||finish||n>20&&target.id!=='return');
    busy=true;failed=false;notice='';
    controller=new AbortController();
    // Writing the sheet and the script takes the strongest model a few minutes at most.
    const timeout=setTimeout(()=>controller.abort('timeout'),finish?240000:95000);
    try {
      let body,generated=false;
      if(eligible){
        notice=finish?'人物シートをまとめています…':'回答に合わせて次の問いを考えています…';render();
        generated=await Promise.race([connection,new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(new Error()),{once:true}))]);
        controller.signal.throwIfAborted();
      }
      if(rv&&!generated)throw new Error('深掘りと修正にはAI接続が必要です。少し待って、もう一度お試しください。');
      if(rv){
        body=await revisitCall(finish?'finish':'ask',state,history,controller);
        controller.signal.throwIfAborted();
      }else if(generated&&(state.guided||finish)){
        const seed=state.seed||{...blankSeed(),mode:'zero'};
        body=await storyCall(finish?'finish':'ask',seed,history,{total:state.total,facts:fixedFacts()},controller);
        controller.signal.throwIfAborted();
      }else if(generated){
        const res=await fetch('./interview',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({mode:finish?'finish':'next',history:history.map(({q,a})=>({q,a})),lens:target?.id}),signal:controller.signal});
        body=await res.json().catch(()=>({error:'通信を確認してください。回答は保持しています。'}));
        controller.signal.throwIfAborted();
        if(!res.ok||body.error)throw new Error(body.error||'通信できませんでした。');
      }else body=finish?(state.guided?localSheet(history):writtenPortrait(history)):target;
      if(!finish&&(!body.question||!Array.isArray(body.options)||body.options.length<8||body.options.length>12))throw new Error('質問を取得できませんでした。もう一度お試しください。');
      if(finish&&state.previousArt)body.artId=state.previousArt;
      if(finish){
        info('reviewStatus','');
        const kept=Object.entries(state.accepted||{}).map(([k,value])=>[k,state.ideas?.[k]||{value,basis:'creative'}]);
        state.ideas={...body.ideas,...Object.fromEntries(kept)};delete body.ideas;
        state.needsRewrite=false;
        if(rv){body.look=rv.portrait.look;body.dialogue=rv.portrait.dialogue;}
        if(state.seed?.facts.look)body.look=state.seed.facts.look;
      }
      state={...state,topic:body.topic,history,question:finish?q:body.question,options:finish?[]:body.options,choice:null,draft:'',detail:'',portrait:finish?body:null,ai:generated,offline};
      save();notice='';
    } catch(err) {
      failed=true;
      notice=controller.signal.aborted?(controller.signal.reason==='timeout'?'応答に時間がかかっています。同じ回答で再試行できます。':'生成を中止しました。回答は保持しています。'):err.message;
    } finally {clearTimeout(timeout);controller=null;busy=false;render();if(!failed)focusStep();}
  }
  $('cancel').onclick=()=>controller?.abort('cancelled');
  $('form').addEventListener('submit',ev=>{ev.preventDefault();send();});
  $('offline').onclick=()=>send(true);
  function back(){
    if(busy||painting||workingReview)return;
    const rv=state.revisit;
    if(rv&&!state.portrait&&state.history.length<=rv.base){
      // Nothing new has been answered yet: leaving restores the sheet as it was.
      if(!confirm((rv.kind==='revise'?'修正':'深掘り')+'をやめて、元の人物シートに戻しますか？'))return;
      Object.assign(state,rv.prev,{portrait:rv.portrait,options:[],choice:null,draft:'',detail:''});
      delete state.revisit;failed=false;notice='';save();render();focusStep();return;
    }
    if(!state.portrait&&(state.draft.trim()||answerValue())&&!confirm('今の回答を取り消し、一つ前の回答を編集しますか？'))return;
    const last=state.history.pop();if(!last)return;
    if(state.portrait?.artId)state.previousArt=state.portrait.artId;
    state.question=last.q;state.portrait=null;
    Object.assign(state,{topic:last.topic,options:last.options,choice:last.choice,draft:last.draft,detail:last.detail,ai:last.ai});
    failed=false;
    notice='';save();render();focusStep();
  }
  $('back').onclick=back; $('revise').onclick=back;
  $('export').onclick=()=>download(state);
  $('oldExport').onclick=()=>download(legacy);
  function sheetLines(data){
    const p=data.portrait;
    return ['COMIXAI Studio｜キャラクター工房',...seedExport(data),'作者の回答',...data.history.map(x=>x.q+'\n'+x.a),
      ...(p?[p.written?'回答から組み立てた案':'AIの提案',...portraitSections(p).map(([k,v])=>k+'\n'+v)]:
      ['下書き',data.question,data.options?.[data.choice]||'',data.draft||''])];
  }
  function saveFile(parts,type,file){
    const url=URL.createObjectURL(new Blob(parts,{type}));
    const a=document.createElement('a');a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  const fileName=data=>'キャラクター工房_'+((data.accepted?.name||data.seed?.facts?.name||'人物シート').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,30)||'人物シート');
  function download(data){saveFile(['\uFEFF',sheetLines(data).join('\n\n')],'text/plain;charset=utf-8',fileName(data)+'.txt');}
  // One self-contained HTML file: the sheet and the drawn comic, readable offline in any browser.
  $('exportAll').onclick=async()=>{
    const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    let image=$('comicImage').getAttribute('src')||'';
    try{
      if(image&&!image.startsWith('data:')){
        const blob=await (await fetch(image)).blob();
        image=await new Promise((ok,ng)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ng;r.readAsDataURL(blob);});
      }
    }catch{image='';}
    const [title,...blocks]=sheetLines(state);
    const body=blocks.map(b=>{const [head,...rest]=b.split('\n');return rest.length?'<h2>'+esc(head)+'</h2><p>'+esc(rest.join('\n'))+'</p>':'<p>'+esc(head)+'</p>';}).join('\n');
    const name=fileName(state);
    saveFile(['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(name)+'</title>'+
      '<style>body{font-family:sans-serif;line-height:1.8;max-width:760px;margin:0 auto;padding:24px;color:#222}h1{font-size:20px}h2{font-size:15px;margin:28px 0 4px;border-bottom:1px solid #ccc}p{white-space:pre-wrap;margin:4px 0}img{max-width:100%;height:auto;margin-top:24px}</style>'+
      '<h1>'+esc(title)+'</h1>\n'+body+(image?'\n<h2>4コマ</h2><img alt="4コマ漫画" src="'+image+'">':'')+'</html>'],'text/html;charset=utf-8',name+'.html');
  };
  /* PAINT */
  /* SHELF */
  render();
})();
