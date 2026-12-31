  const fieldNames=Object.keys(profileLabels);
  const blankSeed=()=>({mode:'seed',idea:'',facts:{},parsed:{},files:[],context:''});
  const isSetup=()=>!!state.setup;
  // "Undecided" typed into a field counts as empty, so the AI proposes it from the answers.
  const undecided=v=>v.trim().length<=40&&/未定|未設定|未決定|未確定|(決めて|決まって|考えて)(い)?(ない|ません)|考え中|検討中|(わ|分)から(ない|ん)|(あと|後)で(決め|考え)|おまかせ|お任せ|(考えて|決めて|提案して)(ください|ほしい|欲しい|くれ)?[。.！!]*$|tbd|^[?？]+$/i.test(v.trim());
  const filled=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v.trim()&&!undecided(v)));
  const typed=s=>s.idea.trim()||Object.keys(filled(s.facts)).length||s.files.length;
  // A finished character reopened for more questions: its own data, the kind of pass and what to look at.
  const revisitSetup=data=>({...blankSeed(),mode:'saved',kind:'deepen',focus:'',idea:data.seed?.idea||'',facts:fixedFacts(data)});
  const chosen=s=>s.mode==='saved'&&!!state.portrait&&!s.choose;
  const sheetText=p=>traits(p).map(([k,v])=>k+'：'+v).join('\n').slice(0,4000);
  const fixedFacts=(data=state)=>({...filled(data.seed?.facts),...data.accepted});
  const lines=o=>Object.entries(o).map(([k,v])=>profileLabels[k]+'：'+v).join('\n');
  let activeController,loadingFiles=false,workingReview=false,pickerShown=false,pickerRun=0;
  function seedMessage(msg,bad=false){
    info('seedStatus',msg,bad);
    if(!canSave)$('seedSaved').textContent='ブラウザに保存できません。';
  }
  function updateSeed(){
    const s=state.setup;
    const count=Object.keys(filled(s.facts)).length;
    $('seedCount').textContent=count+' / '+fieldNames.length;
    $('parseSeed').disabled=!s.idea.trim()&&!s.files.length;
    const saved=s.mode==='saved',ready=saved?chosen(s)&&!!s.focus.trim():!!typed(s);
    $('beginSeed').disabled=!ready;
    $('beginSeed').textContent='この内容で質問を始める';
    $('seedHint').textContent=saved?(chosen(s)?(s.kind==='revise'?'修正：3問':'深掘り：5問')+' ・ AI利用料がかかります':''):
      ready?'内容に応じて8〜20問 ・ AI利用料がかかります':'イメージか設定を、ひとつでも入力すると始められます';
    if(!canSave)$('seedSaved').textContent='ブラウザに保存できません。';
  }
  function showSetup(){
    const s=state.setup;
    $('resumeSeed').hidden=!state.started;
    if(s.mode==='zero')s.mode='seed';
    const saved=s.mode==='saved',picked=chosen(s);
    $('savedBox').hidden=!saved;$('seedBody').hidden=saved&&!picked;
    $('savedPlan').hidden=!picked;$('picker').hidden=picked;
    $('pickedName').textContent=picked?characterCard({...state,setup:null}).title:'';
    $('pickOther').hidden=!picked;
    $('parseRow').hidden=$('sourceFiles').hidden=saved;
    $('ideaTitle').textContent=saved?'いまのイメージ（直したいところは書き換えられます）':'ざっくり、どんなキャラクターをイメージしているか教えてください';
    $('fieldsTitle').textContent=saved?'いまの設定（直したいところは書き換えられます）':'すでに考えている設定を入力してください';
    $('idea').placeholder=s.files.length?'設定文を貼り付けるか、漫画を追加。複数人いるときは、誰を作るか指定してください。':'例：幕末の剣士。剣の腕は誰にも負けないが、実は人一倍怖がり。';
    $('idea').value=s.idea;
    for(const b of document.querySelectorAll('[data-path]'))b.setAttribute('aria-pressed',saved===(b.dataset.path==='saved'));
    if(saved){
      const fix=s.kind==='revise';
      for(const b of document.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',s.kind===b.dataset.kind);
      $('focusTitle').textContent=fix?'どの辺を修正したいですか？':'どの辺を深掘りしたいですか？';
      $('focus').placeholder=fix?'例：優しすぎるので、もっと利己的な面を出したい。口調を荒っぽくしたい。':'例：家族の前ではどう変わるのか。なぜ人に頼れないのか。';
      $('focusNote').textContent='※このあと、その点にしぼって'+(fix?'3':'5')+'問たずねます。答えをもとに、人物シートと4コマを作り直します。';
      if($('focus').value!==s.focus)$('focus').value=s.focus;
    }
    if(saved&&!picked){if(!pickerShown){pickerShown=true;loadPicker();}}
    else{pickerShown=false;pickerRun++;}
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
        s.files=s.files.filter(x=>x!==id);if(!s.files.length)s.mode='seed';clearExtracted(s);remember();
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
    const s=state.setup,saved=b.dataset.path==='saved';
    if(locked()||saved===(s.mode==='saved'))return;
    // "New" from a finished character opens a blank one; the finished one stays in the list.
    if(!saved&&state.portrait)return switchCharacter();
    if(saved&&state.portrait)state.setup=revisitSetup(state);
    else{s.mode=saved?'saved':s.files.length?'existing':'seed';s.kind??='deepen';s.focus??='';delete s.choose;}
    seedMessage('');$('localSeed').hidden=true;localDraft();showSetup();
  };
  for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{state.setup.kind=b.dataset.kind;localDraft();showSetup();};
  $('focus').oninput=()=>{state.setup.focus=$('focus').value;localDraft();updateSeed();};
  $('pickOther').onclick=()=>{if(locked())return;state.setup.choose=true;showSetup();};
  async function loadPicker(){
    const run=++pickerRun,list=$('pickList');
    list.replaceChildren();info('pickHint','保存したキャラを読み込んでいます…');
    try{
      await flushShelf();
      const rows=[];let after=null;
      do{
        const page=await (await shelfFetch(after?'?after='+encodeURIComponent(after):'')).json();
        rows.push(...page.entries);after=page.after;
      }while(after);
      if(run!==pickerRun)return;
      const done=rows.filter(r=>r.stage.includes('完成')&&r.id!==state.book?.id).sort((a,b)=>b.time-a.time);
      info('pickHint',done.length?'人物シートまで作ったキャラから選べます。':'ほかに完成したキャラがいません。「新しいキャラクターを作る」で人物シートまで作ると、ここに並びます。');
      for(const row of done){
        const b=element('button','');b.type='button';b.className='btn pick';
        const text=element('span',row.summary);text.className='small muted';
        b.append(element('strong',row.title),text);b.onclick=()=>pickCharacter(row);list.append(b);
      }
    }catch{if(run===pickerRun)info('pickHint','一覧を読み込めませんでした。通信を確認して、タブを選び直してください。',true);pickerShown=false;}
  }
  async function pickCharacter(row){
    if(locked()||switching)return;
    switching=true;$('seedInputs').disabled=true;info('pickHint','キャラを開いています…');
    try{
      await flushShelf();
      const next=await loadCharacter(row);
      if(!next.portrait)throw Error();
      next.setup=revisitSetup(next);next.started=true;
      localDraft(next,true);
      state=next;canSave=true;failed=false;notice='';currentPerson=null;
      seedMessage('');info('reviewStatus','');syncNote('一覧に保存済み');currentHeading();
      render();$('focus').focus({preventScroll:true});
    }catch{info('pickHint','キャラを開けませんでした。今の作業はそのままです。',true);}
    finally{switching=false;$('seedInputs').disabled=false;}
  }
  async function revisitCall(action,data,history,ctl){
    const rv=data.revisit,cut=Math.max(0,rv.base-28);
    return storyCall(action,data.seed,history.slice(cut),{focus:{kind:rv.kind,text:rv.text},sheet:rv.sheet,base:rv.base-cut,total:rv.total,facts:fixedFacts(data)},ctl);
  }
  async function startRevisit(){
    const d=state.setup,text=d.focus.trim();
    if(activeController||loadingFiles||busy||!chosen(d)||!text)return;
    activeController=new AbortController();
    $('seedInputs').disabled=true;$('cancelSeed').hidden=false;$('localSeed').hidden=true;
    seedMessage('これまでの回答を読み返して、最初の質問を考えています…');
    try{
      if(!await connection)throw Error('深掘りと修正にはAI接続が必要です。');
      activeController.signal.throwIfAborted();
      const old=state.seed||blankSeed(),facts=filled(d.facts);
      const seed={...blankSeed(),mode:old.files?.length?'existing':'seed',idea:d.idea,facts,files:old.files||[],context:old.context||'',
        parsed:Object.fromEntries(Object.keys(old.parsed||{}).filter(k=>old.facts[k]===facts[k]).map(k=>[k,true]))};
      const {guided,total,offline,accepted,ideas,topic}=state;
      const revisit={kind:d.kind,text,base:state.history.length,total:d.kind==='revise'?3:5,sheet:sheetText(state.portrait),
        portrait:state.portrait,prev:{guided,total,offline,accepted,ideas,topic,seed:state.seed}};
      const next={...state,seed,accepted:{},revisit};
      const item=await revisitCall('ask',next,state.history,activeController);
      activeController.signal.throwIfAborted();
      state={...next,setup:null,started:true,guided:true,offline:false,needsRewrite:false,
        ideas:Object.fromEntries(Object.entries(ideas||{}).filter(([k])=>!facts[k])),
        previousArt:state.portrait.artId||state.previousArt,portrait:null,
        question:item.question,options:item.options,topic:item.topic,choice:null,draft:'',detail:'',ai:true};
      info('reviewStatus','');notice='';failed=false;save();render();focusStep();
    }catch(e){seedMessage(e.message,true);}
    finally{activeController=null;$('seedInputs').disabled=false;$('cancelSeed').hidden=true;}
  }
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
          await record(id,await compress(file));s.files.push(id);s.mode='existing';
        }
        clearExtracted(s);remember();
      }
      seedMessage('資料を読み込みました。AIで項目に整理するか、そのまま始められます。');
    }catch(err){seedMessage(err.message,true);}
    finally{loadingFiles=$('seedInputs').disabled=false;showSetup();}
  };
  async function storyCall(action,s,h,opts={},ctl=activeController){
    const images=s.files.length&&['extract','start'].includes(action)?await Promise.all(s.files.map(id=>record(id))):[];
    if(images.some(x=>!x))throw Error('漫画資料を再選択してください。');
    const payload={action,mode:s.files.length?'existing':s.mode==='zero'?'zero':'seed',idea:s.idea,context:s.context||'',facts:filled(s.facts),
      images,history:(opts.focus?h:h.slice(-28)).map(({q,a})=>({q,a})),...opts};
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
    state.setup=state.portrait?revisitSetup(state):structuredClone(state.seed||blankSeed());state.started=true;
    $('localSeed').hidden=true;seedMessage('');
    save();render();seedFocus();
  };
  $('resumeSeed').onclick=()=>{
    cleanupFiles(state.setup,state.seed);delete state.setup;save();render();focusStep();
  };
  $('cancelSeed').onclick=$('cancelReview').onclick=()=>activeController?.abort('cancel');
  $('beginSeed').onclick=()=>state.setup.mode==='saved'?startRevisit():startSeed(false,false);
  $('parseSeed').onclick=()=>startSeed(true,false);
  $('localSeed').onclick=()=>startSeed(false,true);
  async function startSeed(parse,local){
    if(activeController||loadingFiles||busy)return;
    const draft=state.setup;
    const guided=draft.mode!=='zero'&&!!typed(draft);
    if(!parse&&state.started&&(state.history.length||state.portrait||answerValue())&&
      !confirm('最初から質問をやり直します。これまでの回答と人物シートを置き換えますか？'))return;
    activeController=new AbortController();
    $('seedInputs').disabled=true;$('cancelSeed').hidden=false;$('localSeed').hidden=true;
    seedMessage(parse?'資料から明示された設定を整理しています…':'最初の場面を考えています…（1分ほどかかることがあります）');
    // Never wait forever: the server gives up first, this is the backstop.
    const starting=activeController,limit=setTimeout(()=>starting.abort('timeout'),110000);
    try{
      const s=guided?structuredClone(draft):{...blankSeed(),mode:'zero'};
      s.facts=filled(s.facts);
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
          state.setup=s;save();showSetup();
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
    }catch(e){seedMessage(starting.signal.reason==='timeout'?'AIの応答に時間がかかりすぎました。もう一度「質問を始める」を押してください。':e.message,true);$('localSeed').hidden=parse||local;}
    finally{clearTimeout(limit);activeController=null;$('seedInputs').disabled=false;$('cancelSeed').hidden=true;}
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
      scene:[ans(0),ans(1),ans(h.length-2),last],open:'もう一度同じ場面に出会ったら、次はどうする？'};
    return {written:true,portrait:(s.facts.nature||excerpt(s.idea))+'　'+ans(0)+' 本音は「'+ans(1)+'」。',
      publicFace:ans(0),privateFace:ans(1),belief:ans(7),desire:ans(2),fear:ans(5),ethics:ans(3),bonds:ans(6),
      roots:[s.facts.past,ans(8)].filter(Boolean).join('／'),contrast:'表では「'+ans(0)+'」 胸の内は「'+ans(1)+'」',
      principle:ans(4),voice:last,appeal:'最初の一手と、最後に見せる表情の差。',change:ans(6),
      scene:[h[0].q.split('。').slice(0,-1).join('。')+'。'+ans(0),ans(1),'相手が視線を落とす。「本当は、怖かった」',last],
      open:'翌日、今度は相手が守る側に回ったら？'};
  }
  function seedExport(data){
    if(!data.seed&&!data.accepted)return [];
    const f=filled(data.seed?.facts),result=[];
    if(data.seed?.idea)result.push('キャラクターのイメージ\n'+data.seed.idea);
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
    if(state.seed?.idea)facts.append(element('h3','キャラクターのイメージ'),element('p',state.seed.idea));
    for(const parsed of [false,true]){
      const rows=Object.entries(filled(state.seed?.facts)).filter(([k])=>!!state.seed.parsed[k]===parsed);
      if(rows.length)facts.append(element('h3',parsed?'資料からAI整理':'作者の設定'),element('p',lines(Object.fromEntries(rows))));
    }
    if(state.seed)state.seed.facts=filled(state.seed.facts);
    const grid=$('proposalGrid');grid.replaceChildren();
    // A change proposed in the conversation may replace a setting the author already wrote.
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
      const input=element('textarea','');input.className='textarea';input.maxLength=800;
      input.value=accepted||proposal.value;input.rows=Math.max(2,Math.ceil(input.value.length/38));input.readOnly=!!accepted;input.id='proposal-'+k;
      input.setAttribute('aria-label',profileLabels[k]+'の候補');
      label.append(badge,input);
      if(proposal.reason&&!accepted){const why=element('span','根拠：'+proposal.reason);why.className='small muted';label.append(why);}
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
      if(accepted)action('修正する',change(()=>{proposal.value=state.accepted[k];delete state.accepted[k];info('reviewStatus','文章を直せます。直したら「採用」を押してください。');state.needsRewrite=true;}));
      else{
        action('採用',change(()=>{
          if(!input.value.trim()){info('reviewStatus','候補の内容を入力してください。',true);return;}
          state.accepted??={};state.accepted[k]=input.value.trim();proposal.skip=false;
          state.needsRewrite=true;info('reviewStatus','採用しました。必要に応じて下のボタンで脚本も更新できます。');
        }),true);
        action('チャットで修正',change(()=>{proposal.chatOpen=!proposal.chatOpen;}));
        action('別案を出す',()=>reviewCall('again',k));
        action(proposal.skip?'候補に戻す':'見送る',change(()=>{proposal.skip=!proposal.skip;}));
      }
      box.append(label,actions);
      if(proposal.chatOpen&&!accepted){
        const chat=element('div','');chat.className='talk-box';
        for(const t of proposal.talk||[]){
          const row=element('div','');row.className='talk talk--'+t.role;
          row.append(element('strong',t.role==='user'?'あなた':'AI'),element('p',t.text));
          if(t.sources?.length){
            const list=element('p','調べたページ：');list.className='small muted';
            t.sources.forEach((u,i)=>{const a=element('a',new URL(u).hostname);a.href=u;a.target='_blank';a.rel='noopener noreferrer';list.append(i?'、':'',a);});
            row.append(list,Object.assign(element('p','ウェブの内容には誤りもあります。大事な点は、リンク先で確かめてください。'),{className:'small muted'}));
          }
          chat.append(row);
        }
        const say=element('textarea','');say.className='textarea';say.rows=2;say.maxLength=1000;say.id='talkInput-'+k;
        say.placeholder='例：実在の人物を調べて、史実に沿って補って／父親をもっと厳しい人にして';
        say.setAttribute('aria-label',profileLabels[k]+'：AIへの修正の依頼');
        const send=element('button','AIに送る');send.className='btn';send.type='button';send.onclick=()=>talkAbout(k,say.value.trim());
        const status=element('p','');status.className='status';status.id='talkStatus-'+k;status.setAttribute('role','status');
        chat.append(say,send,status);box.append(chat);
      }
      grid.append(box);
    }
  }
  // Chat about one proposal: the author says what to change, the AI rewrites that one field (and may look things up).
  async function talkAbout(k,message){
    const proposal=state.ideas?.[k];
    if(workingReview||painting||busy||!state.portrait||!proposal)return;
    const status='talkStatus-'+k;
    if(!message)return info(status,'直したいことを書いてください。',true);
    workingReview=true;activeController=new AbortController();
    const ctl=activeController,limit=setTimeout(()=>ctl.abort('timeout'),230000);
    const controls=document.querySelectorAll('#suggestions button,#suggestions textarea,#revise,#reset,#changeSeed,#comic button,#comic textarea,#comic input');
    const locked=[...controls].filter(el=>!el.disabled);locked.forEach(el=>el.disabled=true);
    info(status,'考えています…（調べものがあると、2〜3分かかることがあります）');
    let note='',bad=false;
    try{
      const s=state.seed||{...blankSeed(),mode:'zero'};
      const talk=(proposal.talk||[]).slice(-8).map(({role,text})=>({role,text}));
      const reply=await storyCall('chat',s,state.history,{facts:fixedFacts(),sheet:sheetText(state.portrait),message,talk,field:k,current:proposal.value},ctl);
      const next=reply.changes?.[k]?.trim();
      proposal.talk=[...(proposal.talk||[]),{role:'user',text:message},{role:'ai',text:reply.reply,sources:reply.sources}].slice(-12);
      if(next){proposal.value=next;proposal.reason='チャットでの修正：'+excerpt(message);}
      save();note=(next?'案を書き直しました。よければ「採用」を押してください。':'返事が届きました。案は変えていません。')+(reply.searched?'':'（今回はウェブ検索をしていません）');
    }catch(e){note=ctl.signal.reason==='timeout'?'時間がかかりすぎました。もう一度お試しください。':e.message;bad=true;}
    finally{clearTimeout(limit);workingReview=false;activeController=null;locked.forEach(el=>el.disabled=false);paintReview();info(status,note,bad);}
  }
  $('fillSeed').onclick=()=>reviewCall('fill');
  $('refreshStory').onclick=()=>reviewCall('rewrite');
  $('rescript').onclick=()=>reviewCall('script');
  $('rescriptBelow').onclick=()=>{$('frame1').scrollIntoView({block:'center',behavior:'instant'});reviewCall('script');};
  async function reviewCall(action,field){
    if(workingReview||painting||busy)return;
    if(action==='rewrite'&&!confirm('今の人物シートと4コマの脚本を更新します。編集した脚本も置き換わります。続けますか？'))return;
    const script=action==='script',status=script?'scriptStatus':'reviewStatus';
    if(script&&(!state.portrait||!state.history.length))return;
    if(script&&!confirm('4コマの脚本を、AIが新しく書き直します。今の脚本は置き換わります。人物シートは変わりません。続けますか？'))return;
    const s=state.seed||{...blankSeed(),mode:'zero'};
    const facts=fixedFacts();
    if(action==='fill')for(const [k,v] of Object.entries(state.ideas||{}))if(v.value.trim())facts[k]=v.value;
    workingReview=true;activeController=new AbortController();
    const controls=document.querySelectorAll('#suggestions button,#suggestions textarea,#revise,#reset,#changeSeed,#comic button,#comic textarea,#comic input');
    const locked=[...controls].filter(el=>!el.disabled);locked.forEach(el=>el.disabled=true);
    $('cancelReview').hidden=false;
    info(status,script?'新しい4コマを考えています…（1分ほどかかることがあります）':field?profileLabels[field]+'の別案を考えています…':'回答と設定を照らし合わせています…');
    try{
      const reply=await storyCall(action,s,state.history,script?{facts,sheet:sheetText(state.portrait),previous:state.portrait.scene.slice(0,4)}:{facts,field,previous:state.ideas?.[field]?.value});
      activeController.signal.throwIfAborted();
      if(script)state.portrait={...state.portrait,scene:reply.scene};
      else if(action==='rewrite'){
        const {look,dialogue,artId}=state.portrait;
        state.portrait={...reply,look,dialogue,artId};state.needsRewrite=false;
      }else state.ideas={...state.ideas,...reply.ideas};
      save();info(status,script?'脚本を書き直しました。「4コマを描く」で絵にできます。':action==='rewrite'?'更新しました。作画済みの画像は前のままです。':'補完案を更新しました。内容を直接修正して採用できます。');
    }catch(e){info(status,e.message,true);}
    finally{
      workingReview=false;activeController=null;$('cancelReview').hidden=true;locked.forEach(el=>el.disabled=false);
      if(action==='rewrite'||script)render();else paintReview();
    }
  }
