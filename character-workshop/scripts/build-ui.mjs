import {profileLabels} from '../ui/origin.mjs';
import {roles} from '../ui/paint.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {workshopPage,designSystemPage,gatePage} from '../ui/pages.mjs';
const css=readFileSync('ui/tokens.css','utf8')+'\n'+readFileSync('ui/components.css','utf8');
const interview=readFileSync('ui/interview.mjs','utf8').replace(/^export /gm,'');
const labels='const profileLabels='+JSON.stringify(profileLabels)+';\n';
const origin=labels+readFileSync('ui/origin.js','utf8');
const client=readFileSync('ui/client.js','utf8').replace('/* SHELF */',()=>readFileSync('ui/shelf.js','utf8')).replace('/* INTERVIEW */',()=>interview).replace('/* ORIGIN */',()=>origin);
const paint=readFileSync('ui/paint.js','utf8').replace('/* ROLES */',()=>JSON.stringify(roles));
const turntable=readFileSync('ui/turntable.js','utf8');
const page=workshopPage(css,client.replace('/* PAINT */',()=>paint)+'\n'+turntable);
const designPage=designSystemPage(css,turntable);
import {kazuePoster,modelScript} from './kazue-assets.mjs';
const worker=labels+readFileSync('worker/shelf.js','utf8')+'\n'+readFileSync('worker/story.js','utf8')+'\n'+readFileSync('worker/images.js','utf8')+'\n'+readFileSync('worker/editor.js','utf8')+'\n'+readFileSync('worker/index.js','utf8').replace('/* UI_PAGES */','const kazuePoster='+JSON.stringify(kazuePoster)+';\nconst modelScript='+JSON.stringify(modelScript)+';\nconst page='+JSON.stringify(page)+';\nconst designPage='+JSON.stringify(designPage)+';');
mkdirSync('dist/server',{recursive:true});
writeFileSync('dist/server/index.js',worker+'\nexport const gateHtml='+JSON.stringify(gatePage(css,turntable))+';\nexport const defaultStyle='+JSON.stringify({hand:true,...Object.fromEntries(Object.entries(roles).map(([k,r])=>[k,{notes:r[2],touch:r[3]}]))})+';\n');
// Types for a TypeScript host. Generated with the module; do not edit.
writeFileSync('dist/server/index.d.ts',`export interface WorkshopEnv{basePath?:string;authorize?:(request:Request)=>string|null|Promise<string|null>;reserve?:(input:{user:string;route:string})=>boolean|Promise<boolean>;BUCKET?:unknown;SAFETY_ID?:string;OPENAI_API_KEY?:string;OPENAI_MODEL?:string;OPENAI_IMAGE_MODEL?:string}
declare const workshop:{fetch(request:Request,env:WorkshopEnv):Promise<Response>};
export default workshop;
export const gateHtml:string;
export const defaultStyle:{hand:boolean;common:{notes:string;touch:string};character:{notes:string;touch:string};background:{notes:string;touch:string}};
`);
