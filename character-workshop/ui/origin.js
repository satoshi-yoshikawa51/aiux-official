  const fieldNames=Object.keys(profileLabels);
  const blankSeed=()=>({mode:'seed',idea:'',facts:{},parsed:{},files:[],context:''});
  const isSetup=()=>!!state.setup;
  const filled=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v.trim()));
  const typed=s=>s.idea.trim()||Object.keys(filled(s.facts)).length||s.mode==='existing'&&s.files.length;
  const fixedFacts=(data=state)=>({...filled(data.seed?.facts),...data.accepted});
  const lines=o=>Object.entries(o).map(([k,v])=>profileLabels[k]+'：'+v).join('\n');
  let activeController,loadingFiles=false,workingReview=false;
  function seedMessage(msg,bad=false){
    info('seedStatus',msg,bad);
    if(!canSave)$('seedSaved').textContent='ブラウザに保存できません。';
  }
  function updateSeed(){
    const s=state.setup;
    const count=Object.keys(filled(s.facts)).length;
    $('seedCount').textContent=count+' / '+fieldNames.length;
    $('parseSeed').disabled=!s.idea.trim()&&!(s.mode==='existing'&&s.files.length);
    const zero=s.mode==='zero'||!typed(s);
    $('beginSeed').textContent=zero?'質問を始める':'この原案で質問を始める';
    $('seedHint').textContent=zero?'基本20問 ＋ 追加3〜8問':'原案に応じて8〜20問 ・ AI利用料がかかります';
    if(!canSave)$('seedSaved').textContent='ブラウザに保存できません。';
  }
  function showSetup(){
    const s=state.setup;
    $('resumeSeed').hidden=!state.started;
    $('seedBody').hidden=s.mode==='zero';$('zeroHint').hidden=s.mode!=='zero';
    $('sourceFiles').hidden=s.mode!=='existing';
    $('ideaTitle').textContent=s.mode==='existing'?'既存の設定・深掘りしたい人物':'どんなキャラクターを作りたい？';
    $('idea').placeholder=s.mode==='existing'?'設定文を貼り付けるか、漫画を追加。複数人いるときは、誰を深掘りするか指定してください。':'例：幕末の剣士。剣の腕は誰にも負けないが、実は人一倍怖がり。';
    $('idea').value=s.idea;
    for(const b of document.querySelectorAll('[data-path]'))b.setAttribute('aria-pressed',s.mode===b.dataset.path);
    for(const k of fieldNames){
      $('seed-'+k).value=s.facts[k]||'';
      $('parsed-'+k).textContent=s.parsed[k]?' ・ AI整理':'';
    }
    $('sourceThumbs').replaceChildren();
    for(const id of s.files){
      const item=element('div',''),thumb=element('img',''),remove=element('button','外す');
      item.className='thumb';thumb.alt='漫画資料';remove.className='btn';remove.type='button';
      record(id).then(src=>{if(src)thumb.src=src;else thumb.alt='資料を再選択してください';}).catch(()=>{});
      remove.onclick=()=>{
        s.files=s.files.filter(x=>x!==id);clearExtracted(s);remember();
        if(!state.seed?.files.includes(id))record(id,null).catch(()=>{});
        save();showSetup();
      };
      item.append(thumb,remove);$('sourceThumbs').append(item);
    }
    updateSeed();
  }
  function clearExtracted(s){
    for(const k of Object.keys(s.parsed)){
      delete s.facts[k];$('seed-'+k).value='';$('parsed-'+k).textContent='';
    }
    s.parsed={};
  }
  function remember(){
    const s=state.setup;
    if(!s)return;
    s.context='';save();updateSeed();seedMessage('');
  }
  for(const b of document.querySelectorAll('[data-path]'))b.onclick=()=>{
    if(state.setup.files.length&&b.dataset.path==='seed')clearExtracted(state.setup);
    state.setup.mode=b.dataset.path;remember();showSetup();$('localSeed').hidden=true;
  };
  $('idea').oninput=()=>{state.setup.idea=$('idea').value;clearExtracted(state.setup);remember();};
  for(const k of fieldNames)$('seed-'+k).oninput=()=>{
    state.setup.facts[k]=$('seed-'+k).value;
    delete state.setup.parsed[k];$('parsed-'+k).textContent='';remember();
  };
  $('importStory').onclick=()=>$('sourceFile').click();
  $('sourceFile').onchange=async e=>{
    const files=Array.from(e.target.files),s=state.setup;
    e.target.value='';if(!files.length)return;
    loadingFiles=$('seedInputs').disabled=true;
    try{
      for(const file of files){
        if(/\.(txt|md)$/i.test(file.name)){
          if(file.size>60000)throw Error('設定文は合計12,000文字までです。');
          const value=[s.idea,await file.text()].filter(Boolean).join('\n');
          if(value.length>12000)throw Error('設定文は合計12,000文字までです。');
          s.idea=value;
        }else{
          if(s.files.length>=4)throw Error('漫画資料は4枚までです。');
          const id='origin:'+crypto.randomUUID();
          await record(id,await compress(file));s.files.push(id);
        }
        clearExtracted(s);remember();
      }
      seedMessage('資料を読み込みました。AIで項目に整理するか、そのまま始められます。');
    }catch(err){seedMessage(err.message,true);}
    finally{loadingFiles=$('seedInputs').disabled=false;showSetup();}
  };
  async function storyCall(action,s,h,opts={},ctl=activeController){
    const images=s.mode==='existing'&&['extract','start'].includes(action)?await Promise.all(s.files.map(id=>record(id))):[];
    if(images.some(x=>!x))throw Error('漫画資料を再選択してください。');
    const payload={action,mode:s.mode,idea:s.idea,context:s.context||'',facts:filled(s.facts),
      images,history:h.map(({q,a})=>({q,a})),...opts};
    return artPost('./story',payload,ctl);
  }
  function seedFocus(){
    $('originTitle').focus({preventScroll:true});
    $('origin').scrollIntoView({block:'start',behavior:'instant'});
  }
  function cleanupFiles(old,keep){
    for(const id of old?.files||[])if(!keep?.files.includes(id))record(id,null).catch(()=>{});
  }
  $('changeSeed').onclick=()=>{
    if(busy||painting||workingReview)return;
    state.setup=structuredClone(state.seed||blankSeed());state.started=true;
    $('seedDetails').open=!!Object.keys(state.setup.facts).length;$('localSeed').hidden=true;seedMessage('');
    save();render();seedFocus();
  };
  $('resumeSeed').onclick=()=>{
    cleanupFiles(state.setup,state.seed);delete state.setup;save();render();focusStep();
  };
  $('cancelSeed').onclick=$('cancelReview').onclick=()=>activeController?.abort('cancel');
  $('beginSeed').onclick=()=>startSeed(false,false);
  $('parseSeed').onclick=()=>startSeed(true,false);
  $('localSeed').onclick=()=>startSeed(false,true);
  async function startSeed(parse,local){
    if(activeController||loadingFiles||busy)return;
    const draft=state.setup;
    const guided=draft.mode!=='zero'&&!!typed(draft);
    if(!parse&&state.started&&(state.history.length||state.portrait||answerValue())&&
      !confirm('原案から質問をやり直します。これまでの回答と人物シートを置き換えますか？'))return;
    activeController=new AbortController();
    $('seedInputs').disabled=true;$('cancelSeed').hidden=false;$('localSeed').hidden=true;
    seedMessage(parse?'資料から明示された設定を整理しています…':'最初の場面を考えています…');
    try{
      const s=guided?structuredClone(draft):{...blankSeed(),mode:'zero'};
      s.facts=filled(s.facts);if(s.mode!=='existing')s.files=[];
      const online=guided&&!local&&await connection;
      activeController.signal.throwIfAborted();
      if(parse&&!online)throw Error('AI未接続です。項目に直接入力できます。');
      if(guided&&!online&&s.files.length&&!s.idea.trim()&&!Object.keys(s.facts).length)throw Error('画像だけの読み取りにはAI接続が必要です。設定文を入力するとAIなしでも始められます。');
      let item;
      if(online){
        item=await storyCall(parse?'extract':'start',s,[]);
        activeController.signal.throwIfAborted();
        s.context=item.context;
        if(parse){
          let count=0;
          for(const [k,v] of Object.entries(filled(item.extracted))){
            if(s.facts[k]||k==='fixed')continue;
            s.facts[k]=v;s.parsed[k]=true;count++;
          }
          state.setup=s;save();showSetup();$('seedDetails').open=true;
          seedMessage(count?count+'項目を整理しました。違う箇所は直接修正できます。':'新たに確定できる項目はありませんでした。');
          return;
        }
        for(const [k,v] of Object.entries(filled(item.extracted))){
          if(s.facts[k]||k==='fixed')continue;
          s.facts[k]=v;s.parsed[k]=true;
        }
      }else if(guided)item=localScene(s,[],10);
      const oldArt=state.portrait?.artId||state.previousArt;
      cleanupFiles(state.seed,s);cleanupFiles(draft,s);
      state={...fresh(),book:state.book,setup:null,seed:s,started:true,guided,previousArt:oldArt,offline:guided&&!online,
        question:item?.question||first,options:item?.options||opening,ai:!!online,topic:item?.topic,total:item?.total||10};
      info('reviewStatus','');notice='';failed=false;save();render();focusStep();
    }catch(e){seedMessage(e.message,true);$('localSeed').hidden=parse||local;}
    finally{activeController=null;$('seedInputs').disabled=false;$('cancelSeed').hidden=true;}
  }
  function localScene(s,h,total){
    const n=h.length, who=s.facts.name||s.facts.job||'この人';
    const where=s.facts.world?s.facts.world+'。':'';
    const sword=/剣士|武士|幕末|浪人|新選組/.test(s.idea+lines(s.facts));
    const incident=sword?'宿場で、若い浪人が震えながら刀に手をかけた。':'見知らぬ相手が、皆の前で突然「お前のせいだ」と指を差した。';
    if(!n)return {...ask(where+incident+who+'の最初の一手は？','先に相手の名を聞く。|人の陰に隠れる。|周囲に逃げるよう伝える。|目をそらさず一歩踏み込む。|相手の震えをまねて笑う。|背中を向けて立ち去る。|何も言わず、両手を見せる。|「二人で話そう」と低く言う。'),topic:'最初の一手'};
    if(n===total-1)return {...ask('最初の相手が別れ際に「本当は、怖かった」と打ち明けた。最後にどう返す？','「こっちもだ」と手のひらを見せる。|鼻で笑って去る。|「次はないぞ」と耳打ちする。|黙って背をさする。|「知ってたよ」と笑う。|背を向けてやっと息を吐く。|「もう一度言って」とせがむ。|聞こえないふりで隣を歩く。'),topic:'別れ際'};
    const order=[1,3,6,7,9,12,14,19,4,5,8,10,11,13,15,16,17,18];
    const idx=order[n-1];
    return {...basic[idx],topic:phases[Math.min(5,Math.floor(idx/3))]};
  }
  function localSheet(h){
    const ans=i=>excerpt(h[i]?.a||'未定'),s=state.seed;
    const last=ans(h.length-1);
    if(h.some(r=>r.ai))return {written:true,portrait:s.facts.nature||ans(0),tension:ans(1),voice:last,contrast:ans(h.length-2),
      scene:[ans(0),ans(1),last],open:'もう一度同じ場面に出会ったら、次はどうする？'};
    return {written:true,portrait:(s.facts.nature||excerpt(s.idea))+'　'+ans(0)+' 本音は「'+ans(1)+'」。',
      publicFace:ans(0),privateFace:ans(1),belief:ans(7),desire:ans(2),fear:ans(5),ethics:ans(3),bonds:ans(6),
      roots:[s.facts.past,ans(8)].filter(Boolean).join('／'),contrast:'表では「'+ans(0)+'」 胸の内は「'+ans(1)+'」',
      principle:ans(4),voice:last,appeal:'最初の一手と、最後に見せる表情の差。',change:ans(6),
      scene:[h[0].q.split('。').slice(0,-1).join('。')+'。'+ans(0),'相手が視線を落とす。「本当は、怖かった」',last],
      open:'翌日、今度は相手が守る側に回ったら？'};
  }
  function seedExport(data){
    if(!data.seed&&!data.accepted)return [];
    const f=filled(data.seed?.facts),result=[];
    if(data.seed?.idea)result.push('原案\n'+data.seed.idea);
    for(const [k,v] of Object.entries(f))result.push((data.seed.parsed[k]?'資料からAI整理':'作者の設定')+'｜'+profileLabels[k]+'：'+v);
    for(const [k,v] of Object.entries(data.accepted||{}))result.push('採用した設定｜'+profileLabels[k]+'：'+v);
    return result;
  }
  function storyContext(){
    return [state.seed?.idea?.slice(0,1600),lines(fixedFacts())].filter(Boolean).join('\n');
  }
  function paintReview(){
    const p=state.portrait;
    $('review').hidden=!p;if(!p)return;
    const facts=$('facts');facts.replaceChildren();
    if(state.seed?.idea)facts.append(element('h3','原案'),element('p',state.seed.idea));
    for(const parsed of [false,true]){
      const rows=Object.entries(filled(state.seed?.facts)).filter(([k])=>!!state.seed.parsed[k]===parsed);
      if(rows.length)facts.append(element('h3',parsed?'資料からAI整理':'作者の設定'),element('p',lines(Object.fromEntries(rows))));
    }
    const grid=$('proposalGrid');grid.replaceChildren();
    const candidates=Object.entries(state.ideas||{}).filter(([k])=>!state.seed?.facts[k]);
    const missing=fieldNames.filter(k=>k!=='fixed'&&!state.seed?.facts[k]&&!state.ideas?.[k]);
    $('suggestions').hidden=!missing.length&&!candidates.length;
    $('pendingCount').textContent='採用 '+Object.keys(state.accepted||{}).length+' / '+(candidates.length+missing.length);
    $('fillSeed').hidden=!missing.length;
    $('refreshStory').hidden=!state.needsRewrite;
    for(const [k,proposal] of candidates){
      const box=element('section','');box.className='proposal';
      const accepted=state.accepted?.[k],label=element('label',profileLabels[k]);
      const badge=element('span',accepted?'採用済み':proposal.skip?'見送り':proposal.basis==='answer'?'回答から推定':'AIの創作案');
      badge.className='badge '+(accepted?'badge--success':'badge--ai');
      const input=element('textarea','');input.className='textarea';input.rows=2;input.maxLength=500;
      input.value=accepted||proposal.value;input.readOnly=!!accepted;input.id='proposal-'+k;
      input.setAttribute('aria-label',profileLabels[k]+'の候補');
      label.append(badge,input);
      const actions=element('div','');actions.className='actions';
      const action=(txt,fn,primary=false)=>{
        const b=element('button',txt);b.className=primary?'btn btn--primary':'btn btn--quiet';b.type='button';
        b.setAttribute('aria-label',profileLabels[k]+'：'+txt);b.onclick=fn;actions.append(b);
      };
      input.oninput=()=>{proposal.value=input.value;save();};
      const change=fn=>()=>{
        if(workingReview||painting)return;
        fn();save();paintReview();
        $('proposal-'+k)?.focus({preventScroll:true});
      };
      if(accepted)action('採用を取り消す',change(()=>{delete state.accepted[k];info('reviewStatus','採用を取り消しました。');state.needsRewrite=true;}));
      else{
        action('採用',change(()=>{
          if(!input.value.trim()){info('reviewStatus','候補の内容を入力してください。',true);return;}
          state.accepted??={};state.accepted[k]=input.value.trim();proposal.skip=false;
          state.needsRewrite=true;info('reviewStatus','採用しました。必要に応じて下のボタンで脚本も更新できます。');
        }),true);
        action('別案を出す',()=>reviewCall('again',k));
        action(proposal.skip?'候補に戻す':'見送る',change(()=>{proposal.skip=!proposal.skip;}));
      }
      box.append(label,actions);grid.append(box);
    }
  }
  $('fillSeed').onclick=()=>reviewCall('fill');
  $('refreshStory').onclick=()=>reviewCall('rewrite');
  async function reviewCall(action,field){
    if(workingReview||painting||busy)return;
    if(action==='rewrite'&&!confirm('今の人物シートと3コマの脚本を更新します。編集した脚本も置き換わります。続けますか？'))return;
    const s=state.seed||{...blankSeed(),mode:'zero'};
    const facts=fixedFacts();
    if(action==='fill')for(const [k,v] of Object.entries(state.ideas||{}))if(v.value.trim())facts[k]=v.value;
    workingReview=true;activeController=new AbortController();
    const controls=document.querySelectorAll('#suggestions button,#suggestions textarea,#revise,#reset,#changeSeed,#comic button,#comic textarea,#comic input');
    const locked=[...controls].filter(el=>!el.disabled);locked.forEach(el=>el.disabled=true);
    $('cancelReview').hidden=false;
    info('reviewStatus',field?profileLabels[field]+'の別案を考えています…':'回答と設定を照らし合わせています…');
    try{
      const reply=await storyCall(action,s,state.history,{facts,field,previous:state.ideas?.[field]?.value});
      activeController.signal.throwIfAborted();
      if(action==='rewrite'){
        const {look,fine,dialogue,artId}=state.portrait;
        state.portrait={...reply,look,fine,dialogue,artId};state.needsRewrite=false;
      }else state.ideas={...state.ideas,...reply.ideas};
      save();info('reviewStatus',action==='rewrite'?'更新しました。作画済みの画像は前のままです。':'補完案を更新しました。内容を直接修正して採用できます。');
    }catch(e){info('reviewStatus',e.message,true);}
    finally{
      workingReview=false;activeController=null;$('cancelReview').hidden=true;locked.forEach(el=>el.disabled=false);
      if(action==='rewrite')render();else paintReview();
    }
  }
