  const roles=/* ROLES */;
  const keys=Object.keys(roles);
  const factory=()=>({hand:true,...Object.fromEntries(keys.map(key=>[key,{notes:roles[key][2],touch:roles[key][3],refs:[],pick:0}]))});
  let styles=factory(), draftStyle, currentRole='common', painting=false, pageY=0, requestArt, analysis, upload=false, currentPerson, model='', output='', dbError=false;
  function dbOpen(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('comixai-paint-v1:__WORKSHOP_ACCOUNT__',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('art');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
  }
  const db=dbOpen().catch(()=>null);
  async function record(key,value){
    const handle=await db;
    if(!handle)throw Error('このブラウザでは画像を保存できません。');
    return new Promise((resolve,reject)=>{
      const tx=handle.transaction('art',value===undefined?'readonly':'readwrite');
      const store=tx.objectStore('art');
      const op=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key);
      tx.oncomplete=()=>resolve(op.result);
      tx.onabort=()=>reject(Error('保存できません。ブラウザの空き容量を確認してください。'));
    });
  }
  const info=(id,msg,bad=false)=>{const el=$(id);el.textContent=msg;el.classList.toggle('status--error',bad);};
  const refsOf=s=>keys.map(key=>({key,image:s[key].refs[s[key].pick]})).filter(x=>x.image);
  const rulesOf=(s,key)=>({notes:s[key].notes,touch:s[key].touch});
  function summary(){
    $('styleSummary').textContent=(styles.hand?'手描き優先 ・ ':'')+'画風の参考画像 '+refsOf(styles).length+'枚';
  }
  // On the host, one owner decides the style for everyone: "1" may edit and publish it, "0" never sees it.
  const owner=document.body.dataset.owner;
  const published=s=>({hand:s.hand,...Object.fromEntries(keys.map(key=>[key,{...rulesOf(s,key),...(s[key].refs[s[key].pick]?{image:s[key].refs[s[key].pick]}:{})}]))});
  async function sharedStyle(){
    const res=await fetch('./style',{cache:'no-store'});
    if(!res.ok)throw Error();
    const s=await res.json();
    return {hand:s.hand,...Object.fromEntries(keys.map(key=>[key,{notes:s[key].notes,touch:s[key].touch,refs:s[key].image?[s[key].image]:[],pick:0}]))};
  }
  const ready=record('styles').then(async saved=>{
    if(saved)styles=saved;
    // A new device starts from what is currently published.
    else if(owner==='1')styles=await sharedStyle().catch(()=>styles);
  }).catch(()=>{dbError=true;}).then(summary);
  if(owner==='1')$('paintScope').textContent='保存すると、この工房を使う全員の作画に反映されます';
  const settingsMode=()=>location.hash==='#style'&&owner!=='0';
  async function switchView(){
    const active=settingsMode();
    if(active&&!$('main').hidden)pageY=scrollY;
    $('main').hidden=active;$('palette').hidden=!active;
    $('openShelf').hidden=active;
    const link=document.querySelector('.style-link');
    link.href=active?'#work':'#style';link.textContent=active?'制作に戻る':'画風設定';
    document.querySelector('.skip-link').href=active?'#style':'#main';
    if(!active){
      analysis?.abort();draftStyle=null;
      window.scrollTo({top:pageY,behavior:'instant'});return;
    }
    window.scrollTo({top:0,behavior:'instant'});
    $('paintTitle').focus({preventScroll:true});
    $('savePaint').disabled=true;
    await ready;if(!settingsMode())return;
    draftStyle=structuredClone(styles);
    $('hand').checked=draftStyle.hand;
    fillRole(currentRole);$('savePaint').disabled=false;
    info('paintStatus',dbError?'ブラウザの保存機能が利用できません。':'',dbError);
  }
  const leave=()=>{history.replaceState(null,'',location.pathname+location.search);switchView();};
  $('leavePaint').onclick=leave;
  window.addEventListener('hashchange',switchView);
  for(const k of ['notes','touch'])$(k).oninput=()=>{if(draftStyle)draftStyle[currentRole][k]=$(k).value;};
  $('hand').onchange=()=>{if(draftStyle)draftStyle.hand=$('hand').checked;};
  function fillRole(key){
    if(!draftStyle)return;
    currentRole=key;
    for(const btn of document.querySelectorAll('[data-role]'))btn.setAttribute('aria-pressed',btn.dataset.role===key);
    $('paintName').textContent=roles[key][0];$('paintHint').textContent=roles[key][1];
    for(const k of ['notes','touch'])$(k).value=draftStyle[key][k];
    thumbnails();
  }
  for(const btn of document.querySelectorAll('[data-role]'))btn.onclick=()=>fillRole(btn.dataset.role);
  function thumbnails(){
    const group=draftStyle[currentRole];
    $('suggestion').hidden=true;
    $('refCount').textContent=group.refs.length+' / 20';
    $('paintCount').textContent='作画に使用 '+refsOf(draftStyle).length+'枚';
    $('thumbs').replaceChildren();
    group.refs.forEach((src,i)=>{
      const thumb=element('div','');thumb.className='thumb'+(group.pick===i?' active':'');
      const zoom=element('button',''), img=element('img','');
      img.src=src;img.alt='参考画像'+(i+1)+'を拡大';zoom.append(img);
      zoom.onclick=()=>{$('zoomImage').src=src;$('refZoom').showModal();};
      const row=element('div','');row.className='art-row';
      const label=element('label',''),pick=element('input','');
      label.className='paint-check';pick.type='radio';pick.name='ref';pick.checked=group.pick===i;
      pick.onchange=()=>{group.pick=i;thumbnails();$('thumbs').querySelector(':checked').focus();};
      label.append(pick,'使用');
      const del=element('button','外す');del.setAttribute('aria-label','参考画像'+(i+1)+'を外す');
      del.onclick=()=>{group.refs.splice(i,1);if(group.pick>i)group.pick--;if(group.pick>=group.refs.length)group.pick=0;thumbnails();};
      row.append(label,del);thumb.append(zoom,row);$('thumbs').append(thumb);
    });
    $('analyze').disabled=!group.refs.length||!!analysis;
  }
  $('savePaint').onclick=async()=>{
    if(upload||!draftStyle)return;
    $('savePaint').disabled=true;
    try{
      const next=structuredClone(draftStyle);
      await record('styles',next);styles=next;summary();
      if(owner==='1'){
        const res=await fetch('./style',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(published(next))});
        if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||'全員への反映に失敗しました。もう一度保存してください。');
      }
      leave();
    }catch(e){info('paintStatus',e.message,true);}
    finally{$('savePaint').disabled=false;}
  };
  async function compress(file){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>30*1024*1024)throw Error('30MB以下のJPEG、PNG、WebPを選んでください。');
    const bitmap=await createImageBitmap(file).catch(()=>{throw Error('画像を読み込めません。別の画像をお試しください。');});
    try{
      const scale=Math.min(1,1152/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      // Four references plus the script must fit one request on hosts with a 4.5MB limit.
      let url='';
      for(const q of [0.88,0.8,0.7,0.58]){
        url=canvas.toDataURL('image/jpeg',q);
        if(url.length<=900000)break;
      }
      if(!url.startsWith('data:image/jpeg;base64,')||url.length>900000)throw Error('画像を小さくしてお試しください。');
      return url;
    }finally{bitmap.close();}
  }
  $('pickRef').onclick=()=>$('refFile').click();
  $('refFile').onchange=async e=>{
    const files=Array.from(e.target.files);e.target.value='';
    if(!files.length||!draftStyle||upload)return;
    const group=draftStyle[currentRole];
    if(group.refs.length+files.length>20)return info('paintStatus','この画風にはあと'+(20-group.refs.length)+'枚追加できます。',true);
    upload=$('pickRef').disabled=$('savePaint').disabled=true;
    const added=[];
    try{
      for(const f of files)added.push(await compress(f));
      group.refs.push(...added);if(draftStyle)thumbnails();
      info('paintStatus',files.length+'枚追加しました。「保存して戻る」で確定します。');
    }catch(err){info('paintStatus',err.message,true);}
    finally{upload=$('pickRef').disabled=$('savePaint').disabled=false;}
  };
  async function artPost(path,data,ctl){
    const timeout=setTimeout(()=>ctl.abort('timeout'),180000);
    try{
      const sent=JSON.stringify(data);
      if(sent.length>4200000)throw Error('参考画像が多いか大きすぎます。枚数を減らしてお試しください。');
      const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:sent,signal:ctl.signal});
      let body=await res.json().catch(()=>null);
      if(!res.ok||!body)throw Error(body?.error||'通信に失敗しました。もう一度お試しください。');
      if(body.spill){
        // The host returned a large result in slices.
        const {token,parts}=body.spill,pieces=[];
        for(let i=0;i<parts;i++){
          const part=await fetch('./parts/'+token+'/'+i,{cache:'no-store',signal:ctl.signal});
          if(!part.ok)throw Error('生成結果を受け取れませんでした。もう一度お試しください。');
          pieces.push(await part.blob());
        }
        body=JSON.parse(await new Blob(pieces).text());
      }
      return body;
    }catch(e){
      if(ctl.signal.aborted)throw Error(ctl.signal.reason==='timeout'?'応答がタイムアウトしました。':'中止しました。');
      throw e;
    }finally{clearTimeout(timeout);}
  }
  $('analyze').onclick=async()=>{
    if(analysis||!draftStyle)return;
    const key=currentRole, group=draftStyle[key],image=group.refs[group.pick];
    if(!image)return;
    analysis=new AbortController();$('analyze').disabled=true;
    info('paintStatus','選択中の画像を分析しています…');
    try{
      const proposal=await artPost('./analyze-style',{key,image,hand:draftStyle.hand},analysis);
      if(draftStyle?.[currentRole]!==group||group.refs[group.pick]!==image)return;
      $('proposed').textContent='守るべき条件：'+proposal.notes+'\nタッチ：'+proposal.touch;
      $('suggestion').hidden=false;
      $('useDraft').onclick=()=>{group.notes=proposal.notes;group.touch=proposal.touch;fillRole(key);};
      info('paintStatus','');
    }catch(e){info('paintStatus',e.message,true);}
    finally{analysis=null;if(draftStyle)$('analyze').disabled=!draftStyle[currentRole].refs.length;}
  };
  $('discardDraft').onclick=()=>{$('suggestion').hidden=true;};
  connection.then(ok=>{$('aiInfo').textContent=ok?'AI分析にはAPI利用料がかかります。':'AI未接続 ・ 画像と手入力の設定は保存できます。';});
  connection.then(ok=>info('apiState',ok?'APIキー設定済み ・ 接続を確認できます。':'APIキー未設定'));
  $('checkKey').onclick=async()=>{
    $('checkKey').disabled=true;
    info('apiState','画像モデルへの接続を確認中…');
    try{
      const reply=await artPost('./check-key',{},new AbortController());
      info('apiState',reply.message);
    }catch(e){info('apiState',e.message,true);}
    finally{$('checkKey').disabled=false;}
  };
  if(settingsMode())switchView();
  const panels=[1,2,3,4].map(n=>$('frame'+n));
  function showModel(image){
    model=image||'';$('modelThumb').hidden=$('clearModel').hidden=!model;
    if(model)$('modelThumb').src=model;else $('modelThumb').removeAttribute('src');
    $('pickModel').textContent=model?'人物資料を変更':'人物資料を追加';
  }
  function showOutput(value){
    output=value||'';$('comicOutput').hidden=!output;
    if(output){$('comicImage').src=output;$('saveComic').href=output;}
    else{$('comicImage').removeAttribute('src');$('saveComic').removeAttribute('href');}
    $('draw').textContent=output?'同じ設定でもう一度描く':'4コマを描く';
  }
  function updateScript(){
    if(!currentPerson)return;
    currentPerson.scene=panels.map(el=>el.value);
    currentPerson.look=$('look').value;currentPerson.dialogue=$('dialogue').checked;
    save();if(!canSave)info('drawStatus','脚本を保存できませんでした。',true);
    else if(output)info('drawStatus','表示中の画像は前回作画したものです。');
  }
  for(const el of [...panels,$('look'),$('dialogue')])el.oninput=updateScript;
  async function setupComic(p){
    $('comic').hidden=!Array.isArray(p?.scene)||![3,4].includes(p.scene.length);
    if($('comic').hidden){currentPerson=null;return;}
    if(p===currentPerson)return;
    currentPerson=p;
    // Characters made before the four-panel format keep their script; the ending is added by hand.
    const older=p.scene.length===3;
    if(older)p.scene=[...p.scene,''];
    if(!p.artId){p.artId=crypto.randomUUID();save();}
    panels.forEach((el,i)=>{el.value=p.scene[i];});
    $('look').value=p.look||'';$('dialogue').checked=p.dialogue!==false;
    showModel('');showOutput('');summary();info('drawStatus',older?'以前の3コマの脚本です。4コマ目（結）を書き足すと描けます。':'');
    $('draw').disabled=$('pickModel').disabled=true;
    try{
      const [photo,page]=await Promise.all([record('model:'+p.artId),record('page:'+p.artId),ready]);
      if(p!==currentPerson)return;
      showModel(photo);showOutput(page);
    }catch(e){info('drawStatus',e.message,true);}
    finally{if(p===currentPerson)$('draw').disabled=$('pickModel').disabled=false;}
  }
  $('pickModel').onclick=()=>$('modelFile').click();
  async function setModel(file){
    mediaBusy=true;
    const p=currentPerson;
    $('draw').disabled=$('pickModel').disabled=$('clearModel').disabled=true;
    try{
      const image=file?await compress(file):null;
      await record('model:'+p.artId,image);if(p===currentPerson){showModel(image);save();}
    }catch(e){info('drawStatus',e.message,true);}
    finally{mediaBusy=false;if(p===currentPerson)$('draw').disabled=$('pickModel').disabled=$('clearModel').disabled=false;}
  }
  $('modelFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)setModel(file);};
  $('clearModel').onclick=()=>setModel(null);
  $('deleteComic').onclick=async()=>{
    if(painting||!confirm('この4コマの画像を削除しますか？ 脚本と画風設定は残ります。'))return;
    mediaBusy=true;
    try{await record('page:'+currentPerson.artId,null);showOutput('');save();info('drawStatus','');}
    catch(e){info('drawStatus',e.message,true);}
    finally{mediaBusy=false;}
  };
  $('abortDraw').onclick=()=>requestArt?.abort('cancel');
  $('drawAgain').onclick=()=>{$('draw').scrollIntoView({block:'center',behavior:'instant'});$('draw').click();};
  $('draw').onclick=async()=>{
    if(painting||workingReview||!currentPerson)return;
    updateScript();
    const p=currentPerson;
    if(p.scene.some(t=>!t.trim()))return info('drawStatus','4コマすべての脚本を入力してください。',true);
    if(output&&!confirm('作画に成功すると、表示中の画像が置き換わります。再生成しますか？'))return;
    const lock=[...panels,...['look','dialogue','draw','drawAgain','rescript','rescriptBelow','pickModel','clearModel','deleteComic','revise','reset'].map($)];
    lock.forEach(el=>el.disabled=true);
    $('abortDraw').hidden=false;painting=true;requestArt=new AbortController();
    info('drawStatus','4コマを作画しています。このページを開いたままお待ちください。');
    try{
      const refs=owner?[]:refsOf(styles);if(model)refs.unshift({key:'model',image:model});
      const data={scene:p.scene,look:p.look,dialogue:p.dialogue,hand:styles.hand,
        profile:storyContext(),portrait:p.portrait,voice:p.voice,refs,styles:Object.fromEntries(keys.map(key=>[key,rulesOf(styles,key)]))};
      const {png}=await artPost('./paint',data,requestArt);
      if(!png)throw Error('画像を受け取れませんでした。');
      const url='data:image/png;base64,'+png;
      const image=new Image();image.src=url;await image.decode();
      requestArt.signal.throwIfAborted();
      $('abortDraw').hidden=true;
      showOutput(url);
      try{await record('page:'+p.artId,url);save();info('drawStatus','作画が完了しました。このブラウザに保存しました。');}
      catch{info('drawStatus','ブラウザに保存できませんでした。PNGを保存してください。',true);}
    }catch(e){info('drawStatus',e.message,true);}
    finally{painting=false;requestArt=null;lock.forEach(el=>el.disabled=false);$('abortDraw').hidden=true;}
  };
