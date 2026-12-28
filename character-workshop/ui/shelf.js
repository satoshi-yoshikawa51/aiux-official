  // The existing local draft remains the immediate recovery point. Commit a complete
  // character file after an idle interval, or before leaving the current character.
  const shelf=$('shelf');
  let saving=null,delaySave,switching=false,mediaBusy=false,entries=[],generation=0;
  const crop=(text,n)=>Array.from((text||'').trim().replace(/\s+/g,' ')).slice(0,n).join('');
  const hasWork=s=>!!(s.book||s.started||s.history.length||s.portrait||s.draft||s.choice!=null||
    s.setup&&(s.setup.idea.trim()||s.setup.files.length||Object.keys(filled(s.setup.facts)).length));
  function characterCard(s){
    const origin=s.setup||s.seed, facts=origin?.facts||{};
    const hint=origin?.idea||facts.job||facts.nature||s.portrait?.portrait||s.history[0]?.a||s.draft;
    const title=crop(s.book?.label||facts.name||s.accepted?.name||facts.job||hint,32)||'名前未定';
    const stage=s.setup?'原案':s.portrait?'人物シート完成':'回答中 ・ '+s.history.length+'問回答';
    const summary=crop(hint,56);
    return {title,stage,summary:summary===title?crop(facts.nature||s.portrait?.portrait||s.history[0]?.a,56):summary,
      photo:s.book?.photo||origin?.files?.[0]||''};
  }
  function syncNote(text,bad=false){
    $('syncState').textContent=text;$('syncState').classList.toggle('status--error',bad);
    $('retryShelf').hidden=!bad;
  }
  function currentHeading(){
    $('currentName').textContent=hasWork(state)?characterCard(state).title:'新しいキャラ';
    $('newFromWork').hidden=!hasWork(state);$('currentName').disabled=!hasWork(state);
  }
  function save(){
    clearTimeout(delaySave);
    if(hasWork(state)){
      state.book??={id:crypto.randomUUID(),rev:'new'};
      state.book.dirty=true;state.book.time=Date.now();
      syncNote('保存待ち');
      delaySave=setTimeout(()=>flushShelf().catch(()=>{}),1800);
    }else syncNote('');
    localDraft();currentHeading();
  }
  function pendingKeys(s){
    const art=s.portrait?.artId||s.previousArt;
    const files=new Set([...(s.seed?.files||[]),...(s.setup?.files||[])]);
    if(art){files.add('model:'+art);files.add('page:'+art);}
    return [...files];
  }
  async function shelfFetch(path='',options={}){
    const r=await fetch('./characters'+path,{...options,cache:'no-store',signal:AbortSignal.timeout(60000)});
    if(!r.ok){
      const e=Error((await r.json().catch(()=>({}))).error||'一覧を読み込めません。');
      e.status=r.status;throw e;
    }
    return r;
  }
  async function persistBook(){
    while(state.book?.dirty){
      const b=state.book;
      b.dirty=false;
      syncNote('保存中…');
      try{
        const {book,...snapshot}=structuredClone(state);
        const media={};
        for(const key of pendingKeys(snapshot)){
          const value=await record(key);
          if(value)media[key]=value;
          else if(key.startsWith('origin:'))throw Error('漫画資料を再選択してください。');
        }
        if(b.dirty)continue;
        const art=snapshot.portrait?.artId||snapshot.previousArt;
        b.photo=['model:'+art,'page:'+art].find(k=>media[k])||'';
        const card=characterCard(state);
        const file=JSON.stringify({snapshot,media,label:b.label||'',stamp:b.time});
        // Hosts with a small request limit receive a large file in slices and commit it once.
        const bytes=new Blob([file]),slice=3000000;
        const write=async()=>{
          const headers={'Content-Type':'application/json','X-Character-Version':b.rev,
            'X-Character-Card':encodeURIComponent(JSON.stringify(card))};
          if(bytes.size<=slice)return shelfFetch('/'+b.id,{method:'PUT',body:file,headers});
          const upload=crypto.randomUUID(),count=Math.ceil(bytes.size/slice);
          for(let i=0;i<count;i++)await shelfFetch('/'+b.id+'/parts/'+upload+'/'+i,{method:'PUT',
            body:bytes.slice(i*slice,(i+1)*slice),headers:{'Content-Type':'application/octet-stream'}});
          return shelfFetch('/'+b.id,{method:'PUT',body:'{}',headers:{...headers,'X-Character-Parts':upload+':'+count}});
        };
        let response;
        try{response=await write();}
        catch(e){
          if(e.status!==409)throw e;
          // A different tab/device already saved this character. Preserve both versions.
          b.id=crypto.randomUUID();b.rev='new';b.fork=true;
          response=await write();
        }
        const {rev}=await response.json();
        if(!rev)throw Error();
        b.rev=rev;localDraft();
        syncNote(b.fork?'別の画面の更新があったため、別のキャラとして保存しました':'一覧に保存済み');
      }catch(err){
        b.dirty=true;localDraft();
        syncNote(canSave?'このブラウザにのみ保存中':'保存できませんでした',true);
        throw err;
      }
    }
  }
  async function flushShelf(){
    clearTimeout(delaySave);
    if(saving)await saving;
    if(!state.book?.dirty)return;
    if(!saving)saving=persistBook().finally(()=>{saving=null;});
    await saving;
  }
  $('retryShelf').onclick=()=>flushShelf().catch(()=>{});
  window.addEventListener('online',()=>flushShelf().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)flushShelf().catch(()=>{});
  });
  function displayShelf(){
    const list=$('shelfGrid');
    list.replaceChildren();
    const query=$('findCharacter').value.trim().toLowerCase();
    const rows=entries.filter(row=>(row.title+' '+row.summary).toLowerCase().includes(query));
    $('shelfCount').textContent=rows.length+'人';
    info('shelfStatus',!entries.length?'キャラを作り始めると、ここに自動保存されます。':!rows.length?'該当するキャラがいません。':'更新が新しい順');
    for(const row of rows){
      const active=row.id===state.book?.id&&row.rev===state.book.rev;
      const box=element('article','');box.className='shelf-card';
      if(active)box.classList.add('is-current');
      const face=element('div',Array.from(row.title)[0]);face.className='shelf-face';face.setAttribute('aria-hidden','true');
      if(row.photo)record(row.photo).then(src=>{
        if(!src||!face.isConnected)return;
        const img=element('img','');img.alt='';img.src=src;face.replaceChildren(img);
      }).catch(()=>{});
      const body=element('div',''),badge=element('span',row.stage);
      badge.className='badge '+(row.stage.includes('完成')?'badge--success':'badge--ai');
      body.append(badge,element('h3',row.title),element('p',row.summary));
      const date=element('span',new Date(row.time).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}));
      date.className='small muted';
      const actions=element('div','');actions.className='shelf-actions';
      const open=element('button',active?'編集中に戻る':row.stage.includes('完成')?'開く':'続きから');
      open.type='button';open.className='btn';open.setAttribute('aria-label',row.title+'：'+open.textContent);
      open.onclick=()=>active?shelf.close():switchCharacter(row);
      actions.append(date,open);box.append(face,body,actions);list.append(box);
    }
  }
  const locked=()=>busy||painting||workingReview||activeController||loadingFiles||mediaBusy;
  async function browse(){
    if(switching)return;
    const now=++generation;
    $('findCharacter').value='';$('shelfGrid').replaceChildren();$('shelfCount').textContent='';
    entries=[];shelf.showModal();
    $('findCharacter').disabled=$('newCharacter').disabled=true;
    if(locked()){info('shelfStatus','処理が終わってから開いてください。');return;}
    info('shelfStatus','キャラを読み込んでいます…');
    try{
      await flushShelf();
      let after=null;
      const data=[];
      do{
        const page=await (await shelfFetch(after?'?after='+encodeURIComponent(after):'')).json();
        if(generation!==now)return;
        data.push(...page.entries);after=page.after;
      }while(after);
      entries=data.sort((a,b)=>b.time-a.time);
      displayShelf();
      $('findCharacter').disabled=$('newCharacter').disabled=false;
      $('findCharacter').focus({preventScroll:true});
    }catch(e){
      if(generation===now)info('shelfStatus','一覧を開けませんでした。今の作業はそのままです。通信を確認して開き直してください。',true);
    }
  }
  $('openShelf').onclick=browse;
  $('closeShelf').onclick=()=>shelf.close();
  shelf.oncancel=e=>{if(switching)e.preventDefault();};
  shelf.onclose=()=>{generation++;};
  $('findCharacter').oninput=displayShelf;
  async function loadCharacter(row){
    const response=await shelfFetch('/'+row.id);
    const rev=response.headers.get('X-Character-Version');
    const count=Number(response.headers.get('X-Character-Parts'))||1;
    const pieces=[await response.blob()];
    for(let i=1;i<count;i++)pieces.push(await (await shelfFetch('/'+row.id+'/parts/'+encodeURIComponent(rev)+'/'+i)).blob());
    const {snapshot:s,media,label}=JSON.parse(await new Blob(pieces).text());
    if(s?.version!==2||!Array.isArray(s.history)||!Array.isArray(s.options)||typeof s.question!=='string'||!media)throw Error();
    const photo=row.photo;
    s.book={id:row.id,rev,time:row.time,label,photo};
    for(const key of pendingKeys(s)){
      if(!/^(origin|model|page):[0-9a-f-]{36}$/.test(key))throw Error();
      const src=media[key];
      if(src&&!/^data:image\/(png|jpeg|webp);base64,/.test(src))throw Error();
      if(!src&&key.startsWith('origin:'))throw Error();
      await record(key,src||null);
    }
    return s;
  }
  async function switchCharacter(row=null){
    if(locked()||switching)return;
    switching=true;
    if(!shelf.open)shelf.showModal();
    $('closeShelf').disabled=true;$('shelfGrid').inert=true;
    $('findCharacter').disabled=$('newCharacter').disabled=true;
    info('shelfStatus',row?'キャラを開いています…':'今のキャラを保存しています…');
    try{
      await flushShelf();
      const next=row?await loadCharacter(row):fresh();
      localDraft(next,true);
      state=next;canSave=true;failed=false;notice='';currentPerson=null;
      $('seedDetails').open=!!(state.setup&&Object.keys(filled(state.setup.facts)).length);
      $('localSeed').hidden=true;seedMessage('');info('reviewStatus','');
      syncNote(row?'一覧に保存済み':'');currentHeading();
      shelf.close();render();focusStep();
    }catch(e){
      info('shelfStatus','保存または読み込みに失敗しました。切り替えずに今の作業を残しています。通信と空き容量をご確認ください。',true);
    }finally{
      switching=false;$('shelfGrid').inert=false;
      $('closeShelf').disabled=$('findCharacter').disabled=$('newCharacter').disabled=false;
    }
  }
  $('newCharacter').onclick=$('newFromWork').onclick=$('restart').onclick=$('reset').onclick=()=>switchCharacter();
  $('currentName').onclick=()=>{
    if(locked()||!hasWork(state))return;
    const name=prompt('一覧での表示名（空欄なら原案から自動表示）',state.book?.label||characterCard(state).title);
    if(name===null)return;
    state.book??={id:crypto.randomUUID(),rev:'new'};
    state.book.label=crop(name,32);save();
  };
  currentHeading();
  if(hasWork(state)){
    if(state.book?.rev&&!state.book.dirty)syncNote('一覧に保存済み');
    else save();
  }
