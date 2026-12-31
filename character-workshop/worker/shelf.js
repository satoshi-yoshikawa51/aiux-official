// Each character is one portable file (work in progress + its artwork).
// A conditional replacement commits text and images together, never a partial save.
async function shelfRequest(request,bucket,url,json,user){
  if(!user)return json({error:'工房にログインし直してください。'},403);
  const path=url.pathname.match(/^\/characters(?:\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}))?$/);
  if(!path)return json({error:'人物が見つかりません。'},404);
  if(!bucket)return json({error:'一覧に接続できません。'},503);
  const prefix='characters/'+encodeURIComponent(user)+'/';
  const id=path[1],key=prefix+id+'.json';
  const headers={'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
  try{
    if(request.method==='GET'&&!id){
      const cursor=url.searchParams.get('after')||undefined;
      const page=await bucket.list({prefix,cursor,limit:100,include:['customMetadata']});
      const entries=page.objects.map(obj=>({
        id:obj.key.slice(prefix.length,-5),rev:obj.etag,time:obj.uploaded.getTime(),
        ...JSON.parse(decodeURIComponent(obj.customMetadata.card))
      }));
      return json({entries,after:page.truncated?page.cursor:null});
    }
    if(request.method==='GET'){
      const item=await bucket.get(key);
      if(!item)return json({error:'人物が見つかりません。'},404);
      return new Response(item.body,{headers:{...headers,'X-Character-Version':item.etag}});
    }
    if(!id||request.method!=='PUT')return json({error:'操作を確認してください。'},405);
    if(request.headers.get('Origin')!==url.origin)return json({error:'工房を開き直してください。'},403);
    const rev=request.headers.get('X-Character-Version');
    let card;
    try{
      const {title,summary,stage,photo}=JSON.parse(decodeURIComponent(request.headers.get('X-Character-Card')));
      if(![title,summary,stage,photo].every(s=>typeof s==='string'&&s.length<=140)||!title.trim())throw Error();
      card=encodeURIComponent(JSON.stringify({title,summary,stage,photo}));
      if(card.length>1850)throw Error();
    }catch{return json({error:'一覧の表示名を確認してください。'},400);}
    if(!rev||!request.body||request.headers.get('Content-Type')!=='application/json')return json({error:'保存形式を確認してください。'},400);
    if(Number(request.headers.get('Content-Length'))>40000000)return json({error:'画像の容量を減らしてください。'},413);
    const item=await bucket.put(key,request.body,{
      onlyIf:rev==='new'?{etagDoesNotMatch:'*'}:{etagMatches:rev},customMetadata:{card}
    });
    if(!item)return json({error:'別の画面で更新されました。'},409);
    return json({rev:item.etag});
  }catch{return json({error:'工房の保存先に接続できません。'},503);}
}
