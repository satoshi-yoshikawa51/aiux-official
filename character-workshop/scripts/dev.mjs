// Local preview only: one fixture identity, no API key, no persistent bucket.
import {previewBucket} from './preview-bucket.mjs';
const BUCKET=previewBucket();
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
execFileSync(process.execPath,['scripts/build-ui.mjs'],{stdio:'inherit'});
const source=readFileSync('dist/server/index.js','utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const portFlag=process.argv.indexOf('--port');

const port=Number(portFlag>=0?process.argv[portFlag+1]:process.env.PORT||3000);
const host='127.0.0.1';
createServer(async(req,res)=>{try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks);const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(body.length?{body,duplex:'half'}:{})});const response=await worker.fetch(request,{BUCKET,authorize:()=> 'local-preview'});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch{res.writeHead(500);res.end('Preview failed');}}).listen(port,host,()=>console.log('http://127.0.0.1:'+port+'/character-workshop/'));
