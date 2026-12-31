// In-memory project files for local preview and tests only. Not bundled in dist.
export function previewBucket(){
  const files=new Map();
  return {
    async put(key,body,{onlyIf,customMetadata}){
      const current=files.get(key);
      if(onlyIf.etagDoesNotMatch==='*'?current:!current||onlyIf.etagMatches!==current.etag)return null;
      const obj={key,etag:crypto.randomUUID(),customMetadata,uploaded:new Date(),body:await new Response(body).text()};
      files.set(key,obj);
      return obj;
    },
    async get(key){return files.get(key);},
    async list({prefix,cursor,limit}){
      const all=[...files.values()].filter(f=>f.key.startsWith(prefix));
      const offset=Number(cursor)||0,end=offset+limit;
      return {objects:all.slice(offset,end),truncated:end<all.length,cursor:String(end)};
    }
  };
}
