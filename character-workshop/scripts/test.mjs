import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import port from '../dist/server/index.js';
// Private test harness only: inject fixture identities, never mount this as a server.
const worker={fetch:(r,env)=>port.fetch(r,{...env,basePath:'',authorize:()=>r.headers.get('oai-authenticated-user-id')??'fixture',reserve:()=>true})};
const url='https://workshop.test';
const request=(body,extra={})=>new Request(url+'/interview',{method:'POST',headers:{Origin:url,'Content-Type':'application/json','oai-authenticated-user-id':'test-owner',...extra},body:JSON.stringify(body)});
import {basic,plan,nextScene,writtenPortrait,sheetLabels} from '../ui/interview.mjs';
function interview(picks,extras={}){
  const h=[];
  while(h.length<29){
    const step=nextScene(h);
    if(!step)break;
    const {options,question:q,id}=step;
    assert(options.length>=8&&options.length<=12&&new Set(options).size===options.length&&options.every(o=>o.trim()));
    assert(!h.some(r=>r.q===q));
    const choice=(id?extras[id]:picks[h.length])??0;
    const a=choice<0?'作者の独自の答え'+h.length:options[choice];
    assert(a);
    h.push({q,a,id,choice});
  }
  assert(h.length>=23&&h.length<=28);
  assert.equal(h.length,20+plan(h).length);
  assert.equal(h.at(-1).id,'return');
  const result=writtenPortrait(h);
  assert.equal(result.scene.length,4);
  assert(result.scene[0].includes(h[0].a)&&result.scene[3].includes(h.at(-1).a));
  assert(!JSON.stringify(result).includes('undefined'));
  for(const key of Object.keys(sheetLabels))assert(result[key]?.length);
  for(const row of h.slice(15,20))assert(result.roots.includes(row.a));
  return {h,result};
}
const {h:sample}=interview([]);
const history=sample.map(({q,a})=>({q,a}));
const input={mode:'next',lens:'care',history:history.slice(0,21)};
let html=await (await worker.fetch(new Request(url),{})).text();
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert(html.includes('生成を中止')&&html.includes('scene-grid'));
assert.equal((await worker.fetch(request(input,{'oai-authenticated-user-id':''}),{})).status,403);
assert.equal((await worker.fetch(request(input,{Origin:'https://other.test'}),{})).status,403);
assert.equal((await worker.fetch(request({mode:'finish',history:history.slice(0,1)}),{})).status,400);
assert.equal((await worker.fetch(request(input),{})).status,503);
assert.deepEqual(await (await worker.fetch(new Request(url+'/connection'),{})).json(),{configured:false});
const options=['「内緒な」と小指を出す。','手を握り返す。','「寒いだけ」と笑う。','背中に手を隠す。','「怖いよ」と正直に答える。','「次は左手で勝負だ」と言う。','苦笑する。','話をそらす。'];
const original=globalThis.fetch;
let calls=0;
globalThis.fetch=async(target,requestInit)=>{
  assert.equal(target,'https://api.openai.com/v1/responses');
  const payload=JSON.parse(requestInit.body);assert.equal(payload.store,false);assert(payload.instructions.includes(calls?'受けゼリフ':'善意が拒まれた'));
  assert.deepEqual(JSON.parse(payload.input),calls===0?history.slice(0,21):history);
  calls++;
  const result=calls===1?{question:'相手に、震える手を見つけられたら何と言いますか？',options}:{...Object.fromEntries(Object.keys(sheetLabels).map(k=>[k,'模擬応答'])),plot:'場所／相手／望み',scene:['第一の場面','第二の場面','第三の場面','第四の場面'],open:'模擬応答の問い'};
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(result)}]}]});
};
try {
  const next=await worker.fetch(request(input),{OPENAI_API_KEY:'test-placeholder'});assert.equal(next.status,200);const reply=await next.json();assert(reply.question.includes('震える手'));assert.deepEqual(reply.options,options);
  const finish=await worker.fetch(request({mode:'finish',history}),{OPENAI_API_KEY:'test-placeholder'});assert.equal(finish.status,200);assert.equal((await finish.json()).scene.length,4);
  for(const invalid of [[],options.slice(0,4),options.slice(1),[...options.slice(1),options[1]],[...options.slice(1),' ']]){
    globalThis.fetch=async()=>Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({question:'どうする？',options:invalid})}]}]});
    assert.equal((await worker.fetch(request(input),{OPENAI_API_KEY:'test-placeholder'})).status,502);
  }
  globalThis.fetch=async()=>Response.json({error:{code:'insufficient_quota'}},{status:429});
  assert((await (await worker.fetch(request(input),{OPENAI_API_KEY:'test-placeholder'})).json()).error.includes('利用残高'));
  globalThis.fetch=async()=>Response.json({status:'completed',output:[{content:[{type:'output_text',text:'{"scene":[]}'}]}]});
  assert.equal((await worker.fetch(request({mode:'finish',history}),{OPENAI_API_KEY:'test-placeholder'})).status,502);
} finally {globalThis.fetch=original;}
console.log('Passed: client syntax, auth/origin, input validation, key setup state, follow-up, 4-panel output, quota, malformed output (mock API).');

const endings=new Set();
for(let i=0;i<240;i++){
  const picks=basic.map(({options},j)=>(i*7+j)%options.length);
  const {h,result}=interview(picks,{return:i%9});
  endings.add(result.scene.join(''));
}
assert(endings.size>=36);
const fear=interview({0:2,1:2,10:7,14:3}).result;
assert(!JSON.stringify(fear).includes('「「'));
assert(fear.portrait.includes('強気')&&fear.scene[1].includes('袖')&&fear.belief.includes('体'));
const cruelty=interview({6:4,7:4,14:5},{harm:6}).result;
assert(cruelty.portrait.includes('楽しみ')&&cruelty.ethics.includes('観客'));
assert(interview({7:3}).result.portrait.includes('切り札'));
assert(interview({6:1,8:3}).result.portrait.includes('日常'));
assert(interview({1:1,6:3}).result.portrait.includes('手を伸ばす'));
assert.equal(interview(Array(20).fill(-1),{memory:-1,secret:-1,return:-1}).h.length,23);
assert.equal(interview({0:1,1:2,3:6,6:4,7:3,9:0,18:4}).h.length,28);
assert.equal((await worker.fetch(request({...input,lens:'fake'}),{})).status,400);
assert.equal((await worker.fetch(request({mode:'finish',history:history.slice(0,22)}),{})).status,400);
console.log('Passed: 240 paths, fear, cruelty, leverage, indifference, care, free writing, 23–28 questions and full portraits.');

const env={OPENAI_API_KEY:'mock'};
const art=(data,path='/paint',headers={},secret=env)=>worker.fetch(new Request(url+path,{method:'POST',headers:{Origin:url,'Content-Type':'application/json','oai-authenticated-user-id':'owner',...headers},body:JSON.stringify(data)}),secret);
const settings={hand:true,look:'黒髪',portrait:'強がる',voice:'黙れ',scene:['対面','動揺','急変','別れ'],dialogue:false,refs:[],styles:Object.fromEntries(['common','character','background'].map(key=>[key,{notes:key,touch:key+'筆致'}]))};
assert.equal((await art(settings,'/paint',{Origin:'https://other.test'})).status,403);
assert.equal((await art(settings,'/paint',{},{})).status,503);
assert.equal((await art({...settings,scene:['一枚']})).status,400);
assert.equal((await art({...settings,refs:[{key:'model',image:'https://other.test/'}]})).status,400);
assert.equal((await art({},'/check-key',{'oai-authenticated-user-id':''})).status,403);
const image='data:image/jpeg;base64,/9j/'+('YQAA'.repeat(15));
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+yR6sAAAAASUVORK5CYII=';
try{
  const requests=[];
  globalThis.fetch=async(target,init)=>{
    requests.push([target,JSON.parse(init.body||'{}')]);
    if(target.endsWith('/responses'))return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({notes:'原稿',touch:'線'})}]}]});
    return Response.json({data:[{b64_json:png}]});
  };
  assert.equal((await art({},'/check-key')).status,200);
  assert.equal((await (await art(settings)).json()).png,png);
  assert(requests[1][0].endsWith('/images/generations'));
  const refs=['model','common','character','background'].map(key=>({key,image}));
  assert.equal((await art({...settings,refs})).status,200);
  assert.deepEqual(await (await worker.fetch(new Request(url+'/connection'),{'OPENAI API KEY':'test-placeholder'})).json(),{configured:true});
  assert.equal((await art(settings,'/paint',{}, {'OPENAI API KEY':'test-placeholder'})).status,200);
  const [endpoint,data]=requests[2];
  assert(endpoint.endsWith('/images/edits'));
  assert.equal(data.images.length,4);
  for(const line of ['1段目（起）：対面','2段目（承）：動揺','3段目（転）：急変','4段目（結）：別れ','必ず4段','黒髪','かすれ','背景','character筆致','一切描かず','参考画像1：主人公','参考画像4：背景'])assert(data.prompt.includes(line),line);
  assert.deepEqual(await (await art({hand:true,image,key:'character'},'/analyze-style')).json(),{notes:'原稿',touch:'線'});
  assert(requests[4][1].instructions.includes('キャラクターの画風'));
  globalThis.fetch=async()=>Response.json({error:{code:'insufficient_quota'}},{status:429});
  assert((await (await art(settings)).json()).error.includes('上限'));
}finally{globalThis.fetch=original;}
console.log('Passed: mocked image generation, style refs, sheet order, model check, image analysis, quota and input protection.');

const story=(data,headers={})=>worker.fetch(new Request(url+'/story',{method:'POST',headers:{Origin:url,'Content-Type':'application/json','oai-authenticated-user-id':'owner',...headers},body:JSON.stringify(data)}),env);
const seed={action:'start',mode:'existing',idea:'幕末の剣士。',facts:{name:'清十郎',fixed:'不殺'},history:[],context:'',images:[image]};
assert.equal((await story(seed,{Origin:'https://other.test'})).status,403);
assert.equal((await story({...seed,images:['https://example.com/']})).status,400);
const archive=Array.from({length:8},(_,i)=>({q:'問'+i,a:'鞘を握る',draft:'未選択'}));
const finished={...seed,action:'finish',images:[],history:archive,total:8};
assert.equal((await story({...finished,total:9})).status,400);
assert.equal((await story({...finished,action:'again',field:'fixed',previous:'不殺'})).status,400);
let last,malformed=false;
globalThis.fetch=async (_,init)=>{
  last=JSON.parse(init.body);
  const fields=last.text.format.schema.properties;
  const reply=Object.fromEntries(Object.keys(fields).map(k=>[k,'作例']));
  if(fields.extracted)reply.extracted=Object.fromEntries(Object.keys(fields.extracted.properties).map(k=>[k,k==='job'?'剣士':'']));
  if(fields.ideas)reply.ideas=Object.fromEntries(Object.keys(fields.ideas.properties).map(k=>[k,{reason:'黙って稽古した答えから',value:'別案',basis:'creative'}]));
  if(fields.options)Object.assign(reply,{where:'夜の橋',event:'浪人が行く手を塞いだ',ask:'どうする？',options:malformed?Array(8).fill('同じ'):options});
  if(fields.total)reply.total=8;
  if(fields.changes){reply.changes=Object.fromEntries(Object.keys(fields.changes.properties).map(k=>[k,k==='past'?'会津の下級武士の家':'']));reply.sources=['https://example.org/soma','javascript:alert(1)'];}
  if(fields.scene)reply.scene=['出会い','ためらい','急変','別れ'];
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(reply)}]}]});
};
try{
  const started=await (await story(seed)).json();
  assert.equal(started.total,8);assert.equal(started.extracted.job,'剣士');
  // The three parts come back joined into one plain question.
  assert.equal(started.question,'夜の橋。浪人が行く手を塞いだ。どうする？');assert(!('event' in started));assert(!('name' in started.extracted));
  assert.equal(last.input[0].content[1].image_url,image);
  // "Undecided" in a field is an empty field: it is not sent as a fact, and the answers are used to propose it.
  const vague=await story({...finished,action:'ask',history:archive.slice(0,3),facts:{...finished.facts,past:'まだ未定。よく考えて'}});
  assert.equal(vague.status,200);
  const sentInput=JSON.parse(last.input[0].content[0].text);
  assert(!('past' in sentInput.facts)&&sentInput.undecided.includes('生い立ち'));
  // Conversation: the author asks, the AI may search, and only the changed settings come back.
  const chat={...finished,action:'chat',sheet:'本質：強がる',message:'実在の人物を調べて生い立ちを補って',field:'past',current:'道場の娘',talk:[{role:'user',text:'前の相談'},{role:'ai',text:'前の返事'}]};
  assert.equal((await story({...chat,message:''})).status,400);assert.equal((await story({...chat,field:'fixed'})).status,400);
  const talked=await (await story(chat)).json();
  assert.deepEqual(last.tools,[{type:'web_search'}]);assert.equal(last.model,'gpt-6.3-astra');
  assert.deepEqual(talked.changes,{past:'会津の下級武士の家'});assert.deepEqual(talked.sources,['https://example.org/soma']);assert.equal(talked.searched,false);
  // A new strip only: needs the sheet and the previous script, returns four panels and nothing else.
  const rescript={...finished,action:'script',sheet:'本質：強がる',previous:['a','b','c','d']};
  assert.equal((await story({...rescript,sheet:''})).status,400);
  const strip=await (await story(rescript)).json();
  assert.deepEqual(Object.keys(strip),['scene']);assert.equal(strip.scene.length,4);
  // The script is written by the stronger model; questions stay on the everyday one.
  assert.equal(last.model,'gpt-6.3-astra');assert.equal(last.max_output_tokens,16000);
  assert(last.instructions.includes('まったく新しい4コマ')&&last.input[0].content[0].text.includes('previousScene'));
  const asking={...finished,action:'ask',history:archive.slice(0,3)};
  assert.equal((await story(asking)).status,200);assert.equal(last.model,'gpt-4.1-mini');
  assert(last.input[0].content[0].text.includes('鞘を握る')&&!last.input[0].content[0].text.includes('未選択'));
  malformed=true;assert.equal((await story(asking)).status,502);
  const sheet=await (await story(finished)).json();
  assert.equal(sheet.scene.length,4);assert(!('name' in sheet.ideas)&&!('fixed' in sheet.ideas));assert(sheet.ideas.age);
  assert.deepEqual(Object.keys((await (await story({...finished,action:'again',field:'age',previous:'17'})).json()).ideas),['age']);
  const accepted={...finished,action:'rewrite',facts:{...seed.facts,age:'32'}};
  assert.equal((await story(accepted)).status,200);assert(last.input[0].content[0].text.includes('32'));
  assert.equal((await story({...finished,mode:'zero',history, total:undefined})).status,200);
  assert(last.instructions.includes('エレベーター'));
  // Reopening a finished character: a short, focused round on top of the earlier answers.
  malformed=false;
  const more={...finished,action:'ask',focus:{kind:'revise',text:'口調を荒くしたい'},sheet:'表の顔：穏やか',base:8,total:3};
  assert.equal((await story(more)).status,200);
  assert(last.instructions.includes('修正')&&last.instructions.includes('全3問の第1問')&&last.instructions.includes('新しく作って前提にしない'));
  assert.equal(JSON.parse(last.input[0].content[0].text).revisit.answersBefore,8);
  assert.equal((await story({...more,base:9})).status,400);
  assert.equal((await story({...more,focus:{kind:'revise',text:' '}})).status,400);
  assert.equal((await story({...more,action:'finish'})).status,400);
  const extra=[...archive,...archive.slice(0,3).map((r,i)=>({q:'追問'+i,a:'怒鳴る'}))];
  const redone=await story({...more,action:'finish',history:extra});
  assert.equal(redone.status,200);assert.equal((await redone.json()).scene.length,4);
  assert(last.instructions.includes('起承転結')&&last.instructions.includes('新しい方に合わせる'));
  assert.equal((await story({...more,focus:{kind:'deepen',text:'家族の前での顔'},total:5,history:[...extra,{q:'追問3',a:'黙る'}]})).status,200);
  assert(last.instructions.includes('全5問の第5問'));
}finally{globalThis.fetch=original;}
console.log('Passed: story input, protected facts, uploaded material, adaptive interview, completion, selective rewrites and zero mode (mock API).');

import {previewBucket} from './preview-bucket.mjs';
const store={BUCKET:previewBucket()};
const id=crypto.randomUUID();
const file={snapshot:{version:2,history,portrait:{scene:['一','二','三']}},media:{['page:'+id]:image}};
const card=encodeURIComponent(JSON.stringify({title:'清十郎',summary:'幕末の剣士',stage:'人物シート完成',photo:'page:'+id}));
const readFileFor=(owner,ref='')=>worker.fetch(new Request(url+'/characters'+ref,{headers:{'oai-authenticated-user-id':owner}}),store);
const putFile=(rev,origin=url)=>worker.fetch(new Request(url+'/characters/'+id,{method:'PUT',body:JSON.stringify(file),
  headers:{Origin:origin,'oai-authenticated-user-id':'A','Content-Type':'application/json','X-Character-Version':rev,'X-Character-Card':card}}),store);
assert.equal((await readFileFor('')).status,403);
assert.equal((await putFile('new','https://outside.test')).status,403);
const firstSave=await (await putFile('new')).json();
assert(firstSave.rev);
assert.equal((await putFile('new')).status,409);
assert.equal((await putFile(firstSave.rev)).status,200);
assert.equal((await putFile(firstSave.rev)).status,409);
assert.deepEqual(await (await readFileFor('A','/'+id)).json(),file);
assert.equal((await (await readFileFor('A')).json()).entries[0].title,'清十郎');
assert.equal((await readFileFor('B','/'+id)).status,404);
assert.equal((await (await readFileFor('B')).json()).entries.length,0);
console.log('Passed: project file with artwork, account separation, stale versions and list metadata (in-memory bucket).');
