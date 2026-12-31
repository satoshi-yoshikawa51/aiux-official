// COMIXAI Studio｜キャラクター工房
// Server-only. Mount with the verified session and quota hooks described in README.md.
/* UI_PAGES */
function validate(input){
  if(!input || !['next','finish'].includes(input.mode)||!Array.isArray(input.history))return false;
  const rows=input.history;
  if(input.mode==='next'?(rows.length<21||rows.length>26||!Object.hasOwn(lenses,input.lens)):(rows.length<23||rows.length>28))return false;
  return rows.every(row=>row && ['q','a'].every(key=>typeof row[key]==='string'&& row[key].trim().length>0&&row[key].length<=1800));
}
async function handle(request,env){
  const url=new URL(request.url);
  const prefix=env.basePath??'/character-workshop';
  if(prefix && url.pathname===prefix && request.method==='GET')
    return Response.redirect(url.origin+prefix+'/'+url.search,308);
  if(!url.pathname.startsWith(prefix+'/'))return new Response(null,{status:404});
  url.pathname=url.pathname.slice(prefix.length);
  const deny=(status,error)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
  // Never derive identity from inbound "oai-..." headers or a client-provided user ID.
  const user=await env.authorize?.(request);
  if(typeof user!=='string'||!user.trim()||user.length>200)
    return deny(403,'ログインが必要です。');
  const reserve=env.reserve;
  const bucket=env.BUCKET;
  const key=env.OPENAI_API_KEY?.trim()||env['OPENAI API KEY']?.trim();
  env={OPENAI_API_KEY:key,OPENAI_MODEL:env.OPENAI_MODEL,OPENAI_IMAGE_MODEL:env.OPENAI_IMAGE_MODEL};
  const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
  if(url.pathname.startsWith('/characters'))return shelfRequest(request,bucket,url,json,user);
  if(request.method==='GET'&&url.pathname==='/assets/kazue-3d.js')
    return new Response(modelScript,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff'}});
  if(request.method==='GET'&&url.pathname==='/assets/kazue-front.png'){
    const bytes=Uint8Array.from(atob(kazuePoster),c=>c.charCodeAt(0));
    return new Response(bytes,{headers:{'Content-Type':'image/png','Cache-Control':'private, no-cache'}});
  }
  if(request.method==='GET'&&['/','/design-system'].includes(url.pathname)){
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('character-workshop:'+user));
    const scope=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
    return new Response((url.pathname==='/design-system'?designPage:page).replaceAll('__WORKSHOP_ACCOUNT__',scope),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
  }
  if(request.method==='GET'&&url.pathname==='/connection')return json({configured:!!env.OPENAI_API_KEY});
  if(!['/interview','/story','/paint','/analyze-style','/check-key'].includes(url.pathname))return json({error:'ページが見つかりません。'},404);
  if(request.method!=='POST')return json({error:'POSTが必要です。'},405);
  if(request.headers.get('Origin')!==url.origin)return json({error:'画面を開き直してください。'},403);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'入力形式を確認してください。'},415);
  // No generation until the host has reserved an allowance server-side.
  if(key && (typeof reserve!=='function'||await reserve({user,route:url.pathname})!==true))
    return deny(429,'利用枠が未設定か、上限に達しました。');
  if(url.pathname==='/story')return storyRequest(request,env,json);
  if(url.pathname!=='/interview')return artRequest(request,env,json,url.pathname);
  let input;
  try{
    const body=await request.text();
    if(body.length>210000)return json({error:'回答が長すぎます。'},413);
    input=JSON.parse(body);
  }catch{return json({error:'入力を読み取れません。'},400);}
  if(!validate(input))return json({error:'質問と回答の形式を確認してください。'},400);
  if(!env.OPENAI_API_KEY)return json({error:'このサイトのAI接続はまだ設定されていません。回答はこのブラウザに残っています。'},503);
  const finish=input.mode==='finish';
  const fields=finish?['portrait','publicFace','privateFace','belief','desire','fear','ethics','bonds','roots','contrast','principle','voice','appeal','change','plot','scene','open']:['question','options'];
  const itemCount={scene:4,options:8};
  const properties=Object.fromEntries(fields.map(key=>{
    const count=itemCount[key];
    return [key,count?{type:'array',items:{type:'string'},minItems:count,maxItems:count}:{type:'string'}];
  }));
  const system=editorPrompt(finish,input.history.length,input.lens);
  try{
    const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(50000),body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-4.1-mini',store:false,...(env.SAFETY_ID?{safety_identifier:env.SAFETY_ID}:{}),instructions:system,input:JSON.stringify(input.history.map(({q,a})=>({q,a}))),
      max_output_tokens:finish?4200:1400,text:{format:{type:'json_schema',name:'interview_result',strict:true,schema:{type:'object',properties,required:fields,additionalProperties:false}}}})});
    if(!response.ok){
      const failure=await response.json().catch(()=>({}));
      const code=failure.error?.code;
      const error=response.status===401?'APIキーの認証に失敗しました。サイトの接続設定を確認してください。':code==='insufficient_quota'?'OpenAI APIの利用残高または利用上限を確認してください。':response.status===429?'AIが混雑しています。少し時間を置いて再試行してください。':'AIに接続できませんでした。回答を保持しています。';
      return json({error},503);
    }
    const payload=await response.json();
    if(payload.status!=='completed')throw new Error();
    const content=payload.output.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');
    const result=JSON.parse(content);
    const normalize=s=>s.normalize('NFKC').replace(/[\s\p{P}]/gu,'');
    if(!finish && (typeof result.question!=='string'||input.history.some(row=>normalize(row.q)===normalize(result.question))))throw new Error();
    const validText=s=>typeof s==='string'&&s.trim()&&s.length<=1800;
    for(const key of fields){
      const count=itemCount[key],value=result[key];
      // The strip's design note is used only while writing, and is not returned.
      if(key==='plot'){if(!validText(value))throw new Error();delete result.plot;continue;}
      if(!count){ if(!validText(value))throw new Error(); continue; }
      if(!Array.isArray(value)||value.length!==count||!value.every(validText))throw new Error();
      if(key==='options'){
        result.options=value.map(s=>s.trim());
        if(new Set(result.options.map(normalize)).size!==count||result.options.some(s=>s.length>100))throw new Error();
      }
    }
    return json(result);
  }catch{return json({error:'AIの応答を取得できませんでした。同じ回答で再試行できます。'},502);}
}
export default { fetch: handle };