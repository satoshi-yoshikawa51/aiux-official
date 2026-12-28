import assert from 'node:assert/strict';
import app from '../dist/server/index.js';
import {previewBucket} from './preview-bucket.mjs';
const origin='https://site.test', prefix=origin+'/character-workshop';
const auth={authorize:()=> 'reader-1',BUCKET:previewBucket()};
const get=(p,env=auth)=>app.fetch(new Request(prefix+p),env);
assert.equal((await get('')).headers.get('Location'),prefix+'/');
assert.equal((await app.fetch(new Request(origin+'/'),auth)).status,404);
for(const path of ['/','/characters','/connection','/assets/kazue-3d.js']){
  const spoof=new Request(prefix+path,{headers:{'oai-authenticated-user-id':'untrusted'}});
  assert.equal((await app.fetch(spoof,{})).status,403);
  assert.equal((await get(path)).status,200);
}
const html=await (await get('/')).text();
assert(!html.includes('__WORKSHOP_ACCOUNT__')&&!html.includes('素体を見る'));
for(const rel of ['assets/kazue-front.png','assets/kazue-3d.js','story','interview','connection','characters','analyze-style','paint','check-key'])assert(html.includes('./'+rel));
const different=await (await get('/',{authorize:()=> 'reader-2'})).text();
for(const key of ['comixai-character-workshop-v1:','comixai-paint-v1:']){
  const scope=s=>s.split(key)[1].slice(0,64);
  assert.notEqual(scope(html),scope(different));
}
const env={...auth,OPENAI_API_KEY:'test-placeholder'};
const post=(route,extra)=>app.fetch(new Request(prefix+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}),{...env,...extra});
let calls=0;
globalThis.fetch=async()=>{calls++;return Response.json({})};
for(const route of ['/paint','/story','/interview','/check-key','/analyze-style']){
  assert.equal((await post(route,{})).status,429);
  assert.equal((await post(route,{reserve:()=>false})).status,429);
}
assert.equal(calls,0);
assert.equal((await post('/check-key',{reserve:async({user,route})=>user==='reader-1'&&route==='/check-key'})).status,200);
assert.equal(calls,1);
console.log('Passed: nested routes, access, client storage keys, quota gate (mock).');
