import {test,before,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createRequire} from 'node:module';import {DatabaseSync} from 'node:sqlite';
const {build}=createRequire(fs.realpathSync('node_modules/wrangler/package.json'))('esbuild');
let api,db,files,calls,failReceipt=false;
const token='sk_live_fixture_secret_key_not_real',accountId='zernio_tiktok_fixture';
const owner={'oai-authenticated-user-id':'owner-fixture','oai-authenticated-user-email':'vlam1881997@gmail.com','Content-Type':'application/json'};
function put(kind,id,data){db.prepare('INSERT OR REPLACE INTO records(kind,id,data,created_at,updated_at) VALUES(?,?,?,?,?)').run(kind,id,JSON.stringify(data),Date.now(),Date.now());}
async function request(p,method='GET',value,headers=owner){const r=await api.handle(new Request('https://kbl.test/api/'+p,{method,headers,...(value?{body:JSON.stringify(value)}:{})}));return{status:r.status,value:await r.json()};}
before(async()=>{
 db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8').replaceAll('--> statement-breakpoint',''));
 const DB={prepare(sql){let values=[];return{sql,bind(...v){values=v;return this;},async first(){return db.prepare(sql).get(...values)||null;},async all(){return{results:db.prepare(sql).all(...values)};},async run(){if(failReceipt&&sql.startsWith('INSERT OR IGNORE INTO receipts')){failReceipt=false;throw Error('fixture failed write');}return{meta:{changes:Number(db.prepare(sql).run(...values).changes)}};}};},async batch(statements){db.exec('BEGIN');try{const r=[];for(const s of statements)r.push(/^\s*SELECT\b/i.test(s.sql)?await s.all():await s.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
 globalThis.__ZERNIO_ENV={DB,KBL_SOCIAL_ENCRYPTION_KEY:'a'.repeat(64),KBL_PUBLISHER_PUBLIC_BASE_URL:'https://kbl.test',BUCKET:{async head(id){return files.has(id)?{size:files.get(id).byteLength}:null;},async get(id){const b=files.get(id);return b?{body:b,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}:null;},async delete(id){files.delete(id);}}};
 fs.mkdirSync('.sites-runtime',{recursive:true});
 fs.writeFileSync('.sites-runtime/test-zernio-entry.ts',"export {handle} from '../lib/kbl/api.ts'; export {processZernio} from '../lib/kbl/zernio.ts'; export {cleanup} from '../lib/kbl/pipeline.ts'; export {localRetentionStatus} from '../lib/kbl/local-retention.ts';");
 await build({entryPoints:['.sites-runtime/test-zernio-entry.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/test-zernio-api.mjs',plugins:[{name:'test-env',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'fake-env'}));b.onLoad({filter:/.*/,namespace:'fake-env'},()=>({contents:'export const env=globalThis.__ZERNIO_ENV;',loader:'js'}));}}]});
 api=await import(pathToFileURL(path.resolve('.sites-runtime/test-zernio-api.mjs')).href+'?v='+Date.now());
});
beforeEach(()=>{
 db.exec('DELETE FROM records; DELETE FROM jobs; DELETE FROM receipts; DELETE FROM assets; DELETE FROM events;');
 files=new Map();calls=[];
 put('settings','main',{publicationEnabled:true,publicationStandbyEnabledAt:1,publicationAutomation:{tiktok:true},requiredPlatforms:['website']});
 globalThis.fetch=async(u,o={})=>{
  calls.push({u,o});
  if(u==='https://api.zernio.com/v2/accounts')return Response.json({data:[{id:accountId,platform:'tiktok',displayName:'Tiệm Vàng Kim Bảo Lâm',username:'tiemvangkimbaolam',status:'connected',isActive:true,needsReconnection:false}],pagination:{nextCursor:null,hasMore:false}});
  throw Error('unhandled fixture '+u);
 };
});

test('Admin only, encrypted key never echoed, blocks activation if old TikTok outbox unresolved',async()=>{
 assert.equal((await request('admin/publication-zernio','GET',null,{})).status,401);
 const saved=await request('admin/publication-zernio','POST',{action:'save',apiKey:token});
 assert.equal(saved.status,200);
 assert.equal(JSON.stringify(saved.value).includes(token),false);
 assert.equal(db.prepare("SELECT data FROM records WHERE kind='zernio-config'").get().data.includes(token),false);
 put('tiktok-delivery','old',{status:'attention'});
 const blocked=await request('admin/publication-zernio','POST',{action:'enable',confirm:true,accountId,privacy:'PUBLIC_TO_EVERYONE',promotional:true,aiGenerated:true});
 assert.equal(blocked.status,409);
});

test('full Zernio v2 flow on guide video: signed media HEAD+GET, asset retention, atomic TikTok receipt, standby shows active',async()=>{
 await request('admin/publication-zernio','POST',{action:'save',apiKey:token});
 const enabled=await request('admin/publication-zernio','POST',{action:'enable',confirm:true,accountId,privacy:'PUBLIC_TO_EVERYONE',promotional:true,aiGenerated:true,allowComment:true});
 assert.equal(enabled.status,200);
 const standby=await request('admin/publication-automation','GET');
 assert.equal(standby.value.channels.find(c=>c.platform==='tiktok').status,'active');
 const sid='c'.repeat(32),aid='d'.repeat(64),stamp=Date.now();
 put('story',sid,{kind:'guide',platforms:['website'],editionAt:stamp});
 put('publication-prepared','editorial:video',{storyId:sid,kind:'guide',variant:'video',assetIds:[aid],editionAt:stamp,orderedAt:stamp,captions:{tiktok:'Cẩm nang vàng Kim Bảo Lâm #CamNangVang'}});
 for(const [stage,result] of [['review',{approved:true}],['image-review',{approved:true}],['render',{videoId:aid,duration:45}]]){
  db.prepare('INSERT INTO jobs(id,story_id,stage,status,owner,result,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(`KBL-${sid}-${stage}`,sid,stage,'complete','worker-1',JSON.stringify(result),stamp,stamp);
 }
 db.prepare('INSERT INTO assets(id,story_id,mime,bytes,purpose,created_at) VALUES(?,?,?,?,?,?)').run(aid,sid,'video/mp4',4,'video-temp',stamp);
 files.set(aid,new Uint8Array([0,0,0,24]));
 db.prepare('INSERT INTO receipts(id,story_id,platform,variant,external_id,url,at) VALUES(?,?,?,?,?,?,?)').run(sid+':website',sid,'website','website',sid,'/tin-tuc/'+sid,stamp);

 let postedMediaUrl='';
 globalThis.fetch=async(u,o={})=>{
  calls.push({u,o});
  if(u==='https://api.zernio.com/v2/posts'&&o.method==='POST'){
   const body=JSON.parse(o.body);
   postedMediaUrl=body.mediaItems[0].url;
   return Response.json({id:'zpost_1',status:'published',platforms:[{platform:'tiktok',accountId,status:'published',platformPostUrl:null}]},{status:201});
  }
  if(u==='https://api.zernio.com/v2/posts/zpost_1'){
   return Response.json({id:'zpost_1',status:'published',platforms:[{platform:'tiktok',accountId,status:'published',platformPostUrl:'https://www.tiktok.com/@tiemvangkimbaolam/video/7777777777'}]});
  }
  throw Error('unexpected '+u);
 };

 // Concurrent cron ticks only send once
 await Promise.all([api.processZernio('https://kbl.test'),api.processZernio('https://kbl.test')]);
 assert.equal(calls.filter(c=>c.u==='https://api.zernio.com/v2/posts').length,1);
 assert.ok(postedMediaUrl.startsWith('https://kbl.test/api/publishing-media/'));

 // HEAD and GET on signed publishing-media grant both succeed
 const headRes=await api.handle(new Request(postedMediaUrl,{method:'HEAD'}));
 assert.equal(headRes.status,200);
 assert.equal(headRes.headers.get('content-type'),'video/mp4');
 const getRes=await api.handle(new Request(postedMediaUrl,{method:'GET'}));
 assert.equal(getRes.status,200);

 // Pending Zernio delivery protects both R2 cleanup and LocalWorker retention!
 db.prepare("DELETE FROM records WHERE kind='publication-prepared'").run();
 await api.cleanup();
 assert.ok(files.has(aid),'R2 video must be kept while Zernio delivery is verifying');
 const retPending=await api.localRetentionStatus('worker-1',[sid]);
 assert.equal(retPending.stories[0].eligible,false);
 assert.equal(retPending.stories[0].reason,'delivery-unsettled');

 // Atomic receipt rollback test
 failReceipt=true;
 await assert.rejects(api.processZernio('https://kbl.test'),/fixture failed write/);
 assert.equal(db.prepare("SELECT COUNT(*) n FROM receipts WHERE platform='tiktok'").get().n,0);

 // Succeeds cleanly on next tick
 await api.processZernio('https://kbl.test');
 const receipt=db.prepare("SELECT external_id,url FROM receipts WHERE platform='tiktok'").get();
 assert.equal(receipt.external_id,'7777777777');
 assert.equal(receipt.url,'https://www.tiktok.com/@tiemvangkimbaolam/video/7777777777');

 // Once settled, local retention allows cleanup!
 const retDone=await api.localRetentionStatus('worker-1',[sid]);
 assert.equal(retDone.stories[0].eligible,true);
});
