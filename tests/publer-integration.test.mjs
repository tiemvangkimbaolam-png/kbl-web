import {test,before,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createRequire} from 'node:module';import {DatabaseSync} from 'node:sqlite';
const {build}=createRequire(fs.realpathSync('node_modules/wrangler/package.json'))('esbuild');
let api,db,files,calls,failReceipt=false;
const token='fixture-secret-api-key-not-real',workspaceId='workspace-fixture',accountId='tiktok-fixture';
const owner={'oai-authenticated-user-id':'owner-fixture','oai-authenticated-user-email':'vlam1881997@gmail.com','Content-Type':'application/json'};
function put(kind,id,data){db.prepare('INSERT OR REPLACE INTO records(kind,id,data,created_at,updated_at) VALUES(?,?,?,?,?)').run(kind,id,JSON.stringify(data),Date.now(),Date.now());}
async function request(p,method='GET',value,headers=owner){const r=await api.handle(new Request('https://kbl.test/api/'+p,{method,headers,...(value?{body:JSON.stringify(value)}:{})}));return{status:r.status,value:await r.json()};}
before(async()=>{
 db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8').replaceAll('--> statement-breakpoint',''));
 const DB={prepare(sql){let values=[];return{bind(...v){values=v;return this;},async first(){return db.prepare(sql).get(...values)||null;},async all(){return{results:db.prepare(sql).all(...values)};},async run(){if(failReceipt&&sql.startsWith('INSERT OR IGNORE INTO receipts')){failReceipt=false;throw Error('fixture failed write');}return{meta:{changes:Number(db.prepare(sql).run(...values).changes)}};}};},async batch(statements){db.exec('BEGIN');try{const r=[];for(const s of statements)r.push(await s.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
 globalThis.__PUBLER_ENV={DB,KBL_SOCIAL_ENCRYPTION_KEY:'a'.repeat(64),BUCKET:{async get(id){const b=files.get(id);return b?{arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}:null;},async delete(id){files.delete(id);}}};
 fs.mkdirSync('.sites-runtime',{recursive:true}); fs.writeFileSync('.sites-runtime/test-publer-entry.ts',"export {handle} from '../lib/kbl/api.ts'; export {processPubler} from '../lib/kbl/publer.ts'; export {cleanup} from '../lib/kbl/pipeline.ts';"); await build({entryPoints:['.sites-runtime/test-publer-entry.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/test-publer-api.mjs',plugins:[{name:'test-env',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'fake-env'}));b.onLoad({filter:/.*/,namespace:'fake-env'},()=>({contents:'export const env=globalThis.__PUBLER_ENV;',loader:'js'}));}}]});
 api=await import(pathToFileURL(path.resolve('.sites-runtime/test-publer-api.mjs')).href+'?v='+Date.now());
});
beforeEach(()=>{db.exec('DELETE FROM records; DELETE FROM jobs; DELETE FROM receipts; DELETE FROM assets; DELETE FROM events;');files=new Map();calls=[];put('settings','main',{publicationEnabled:true,requiredPlatforms:['website']});globalThis.fetch=async(u,o={})=>{calls.push({u,o});if(u==='https://app.publer.com/api/v1/accounts')return Response.json([{id:accountId,name:'TikTok fixture',provider:'tiktok',privacy_settings:{privacy:'PUBLIC_TO_EVERYONE'}}]);throw Error('unhandled fixture');};});
test('Admin scope only; credentials are encrypted and not echoed; old direct unknown blocks activation',async()=>{
 assert.equal((await request('admin/publication-publer','GET',null,{})).status,401);
 const saved=await request('admin/publication-publer','POST',{action:'save',workspaceId,apiKey:token});assert.equal(saved.status,200);assert.equal(JSON.stringify(saved.value).includes(token),false);
 assert.equal(db.prepare("SELECT data FROM records WHERE kind='publer-config'").get().data.includes(token),false);
 put('tiktok-delivery','old',{status:'attention'});
 const result=await request('admin/publication-publer','POST',{action:'enable',confirm:true,accountId,privacy:'PUBLIC_TO_EVERYONE',promotional:true,aiGenerated:true});assert.equal(result.status,409);
 assert.ok(db.prepare("SELECT id FROM records WHERE kind='tiktok-delivery' AND id='old'").get());
});
test('real API code with SQLite fixture: new video through Publer, cleanup holds pending assets, receipt verified without altering gold settings',async()=>{
 await request('admin/publication-publer','POST',{action:'save',workspaceId,apiKey:token});
 const enabled=await request('admin/publication-publer','POST',{action:'enable',confirm:true,accountId,privacy:'PUBLIC_TO_EVERYONE',promotional:true,aiGenerated:true});assert.equal(enabled.status,200);
 const settingsBefore=db.prepare("SELECT data FROM records WHERE kind='settings'").get().data;
 const sid='a'.repeat(32),aid='b'.repeat(64),stamp=Date.now();
 put('story',sid,{kind:'news',platforms:['website'],editionAt:stamp});put('publication-prepared','editorial:video',{storyId:sid,kind:'news',variant:'video',assetIds:[aid],editionAt:stamp,orderedAt:stamp,captions:{tiktok:'Bản tin fixture'}});
 for(const [stage,result] of [['review',{approved:true}],['image-review',{approved:true}],['render',{videoId:aid,duration:64}]])db.prepare('INSERT INTO jobs(id,story_id,stage,status,result,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(sid+stage,sid,stage,'complete',JSON.stringify(result),stamp,stamp);
 db.prepare('INSERT INTO assets(id,story_id,mime,bytes,purpose,created_at) VALUES(?,?,?,?,?,?)').run(aid,sid,'video/mp4',3,'video-temp',stamp);files.set(aid,new Uint8Array([1,2,3]));
 db.prepare('INSERT INTO receipts(id,story_id,platform,variant,external_id,url,at) VALUES(?,?,?,?,?,?,?)').run(sid+':website',sid,'website','images',sid,'https://kbl.test/tin-tuc/'+sid,stamp);
 globalThis.fetch=async(u,o={})=>{calls.push({u,o});if(u.endsWith('/media'))return Response.json({id:'media-fixture',type:'video',path:'https://publer.test/video.mp4'});if(u.endsWith('/posts/schedule/publish'))return Response.json({job_id:'job-fixture'});if(u.includes('/job_status/'))return Response.json({data:{status:'complete'}});if(u.includes('/posts?'))return Response.json({posts:[{network:'tiktok',account_id:accountId,state:'published',text:JSON.parse(db.prepare("SELECT data FROM records WHERE kind='publer-delivery'").get().data).caption,post_link:'https://www.tiktok.com/@fixture/video/12345'}]});throw Error('fixture unexpected');};
 await Promise.all([api.processPubler(),api.processPubler()]);assert.equal(calls.filter(c=>c.u.endsWith('/media')).length,1);
 db.prepare("DELETE FROM records WHERE kind='publication-prepared'").run();await api.cleanup();assert.ok(files.has(aid),'Pending Publer video must survive normal social cleanup');
 await api.processPubler();assert.equal(db.prepare("SELECT COUNT(*) n FROM receipts WHERE platform='tiktok'").get().n,0);
 failReceipt=true;await assert.rejects(api.processPubler(),/fixture failed write/);assert.equal(JSON.parse(db.prepare("SELECT data FROM records WHERE kind='publer-delivery'").get().data).state.phase,'job');assert.equal(db.prepare("SELECT COUNT(*) n FROM receipts WHERE platform='tiktok'").get().n,0);
 await api.processPubler();assert.equal(db.prepare("SELECT external_id FROM receipts WHERE platform='tiktok'").get().external_id,'12345');
 await api.processPubler();assert.equal(calls.filter(c=>c.u.endsWith('/posts/schedule/publish')).length,1);
 assert.equal(db.prepare("SELECT data FROM records WHERE kind='settings'").get().data,settingsBefore);
});
