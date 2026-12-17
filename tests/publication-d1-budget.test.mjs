import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

const require=createRequire(fs.realpathSync('node_modules/wrangler/package.json'));
const {build}=require('esbuild'),{Miniflare}=require('miniflare');
const migrations=fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort();
const addition='0007_outbox_story_lookup.sql';
// Frozen pre-optimization query, retained only as a behavior/budget baseline.
const previousCandidates="SELECT id,data FROM records p WHERE kind='product' AND NOT EXISTS(SELECT 1 FROM records u WHERE u.kind='product-used' AND u.id=p.id) AND NOT EXISTS(SELECT 1 FROM records e WHERE e.kind='product-edition' AND (json_extract(e.data,'$.productId')=p.id OR EXISTS(SELECT 1 FROM json_each(json_extract(e.data,'$.productIds')) j WHERE j.value=p.id))) AND NOT EXISTS(SELECT 1 FROM records h WHERE h.kind='product-photo-hold' AND h.id=p.id||':'||json_extract(p.data,'$.imageIds[0]')) AND EXISTS(SELECT 1 FROM assets a WHERE a.id=json_extract(p.data,'$.imageIds[0]') AND a.purpose='product' AND a.deleted_at IS NULL AND a.mime LIKE 'image/%') ORDER BY created_at,id";
let mod;
before(async()=>{
 await build({stdin:{contents:"export {candidateQuery,productPublicationStatus} from './lib/kbl/product-schedule';export {unfinishedStoryHeadQuery} from './lib/kbl/story-order';",resolveDir:process.cwd(),loader:'ts'},bundle:true,format:'esm',platform:'node',outfile:'.sites-runtime/publication-d1-budget.mjs',plugins:[{name:'env',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const env=globalThis.__PUBLICATION_D1_ENV;'}));}}]});
 globalThis.__PUBLICATION_D1_ENV={};
 mod=await import(pathToFileURL(path.resolve('.sites-runtime/publication-d1-budget.mjs')).href);
});
const migrateSql=f=>fs.readFileSync('drizzle/'+f,'utf8').replaceAll('--> statement-breakpoint','');

test('candidate history is equivalent for legacy/batch/null/numeric IDs, holds, assets and live eligibility',async()=>{
 const db=new DatabaseSync(':memory:');
 try {
  for(const f of migrations.filter(f=>f!==addition))db.exec(migrateSql(f));
  const seed=(kind,id,data,at=1)=>db.prepare('INSERT INTO records(kind,id,data,created_at,updated_at) VALUES(?,?,?,?,?)').run(kind,id,JSON.stringify(data),at,at);
  const asset=(id,extra={})=>db.prepare('INSERT INTO assets(id,mime,bytes,purpose,public,deleted_at,created_at) VALUES(?,?,10,?,1,?,1)').run(id,extra.mime||'image/png',extra.purpose||'product',extra.deleted_at||null);
  const defaults={source:'pos',published:true,available:true,price:100,weight:1,sku:'SKU',name:'Mẫu thử',purity:'999.9'};
  const rows=[['legacy'],['batch'],['used'],['held'],['missing'],['deleted'],['video'],['other-purpose'],['123',{source:'other'}],['123.0',{source:'other'}],['456',{source:'other'}],['true',{source:'other'}],['fresh-a'],['fresh-b',{imageIds:['fresh-a']}],['not-pos',{source:'other'}],['hidden',{published:false}],['sold',{available:false}],['pos-missing',{posMissing:true}],['no-price',{price:0}],['no-weight',{weight:0}],['no-sku',{sku:''}],['no-name',{name:''}],['no-purity',{purity:''}],['empty-images',{imageIds:[]}]];
  for(const [id,extra={}] of rows){seed('product',id,{...defaults,imageIds:[id],...extra},id==='fresh-b'?2:1);if(!['missing','fresh-b'].includes(id))asset(id,id==='deleted'?{deleted_at:1}:id==='video'?{mime:'video/mp4'}:id==='other-purpose'?{purpose:'news'}:{});}
  seed('product-edition','legacy-edition',{productId:'legacy'});
  seed('product-edition','batch-edition',{productIds:['batch',null,'batch',123,123.0,true]});
  seed('product-edition','numeric-legacy',{productId:456});
  seed('product-edition','empty-legacy',{productId:null,productIds:[null]});
  seed('product-edition','mixed',{productId:'unknown',productIds:[]});
  seed('product-used','used',{marker:'reservation'});
  seed('product-photo-hold','held:held',{reason:'Photo mismatch'});
  seed('pos-sync','product',{receivedAt:100});
  const same=()=>assert.deepEqual(db.prepare(mod.candidateQuery).all(),db.prepare(previousCandidates).all());
  same();
  const env=globalThis.__PUBLICATION_D1_ENV;
  env.DB={prepare(q){let args=[];const stmt={bind(...a){args=a;return stmt;},async first(){return db.prepare(q).get(...args)||null;},async all(){return{results:db.prepare(q).all(...args)};}};return stmt;}};
  const status=await mod.productPublicationStatus(100);
  assert.equal(status.fresh,true);assert.equal(status.eligible,1);assert.equal(status.nextBatchCount,1);
  // A new reservation is observed on the next call; no cached candidate list.
  seed('product-used','fresh-a',{marker:'new-reservation'});same();
  assert.equal((await mod.productPublicationStatus(100)).eligible,1); // shared photo fresh-b is still allowed by the old contract
  seed('product-used','fresh-b',{marker:'new-reservation'});same();
  assert.equal((await mod.productPublicationStatus(100)).eligible,0);
  assert.equal((await mod.productPublicationStatus(300101)).fresh,false);
 } finally {db.close();}
});

test('outbox index preserves states/leases/receipts and immediately observes parked/released lanes',()=>{
 const db=new DatabaseSync(':memory:');
 try {
  for(const f of migrations.filter(f=>f!==addition))db.exec(migrateSql(f));
  for(const lane of ['product','guide','gold']){
   for(const [suffix,status,at] of [['old','published',1],['next','working',2]])db.prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('story',?,?,?,?)").run(lane+'-'+suffix,JSON.stringify({kind:lane,status}),at,at);
   db.prepare("INSERT INTO jobs(id,story_id,stage,status,lease_hash,lease_until,result,result_hash,created_at,updated_at) VALUES(?,?,'publish','running','preserve-lease',999999,'preserve-result','preserve-hash',1,1)").run(lane+'-job',lane+'-old');
   db.prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('publishing-outbox',?,?,1,1)").run(lane+'-ob',JSON.stringify({storyId:lane+'-old',state:{phase:'ready',externalId:'preserve-id'}}));
  }
  db.prepare("INSERT INTO receipts(id,story_id,platform,external_id,url,at) VALUES('receipt','product-old','website','preserve-external','https://example.test/preserved',1)").run();
  const snapshot=()=>({records:db.prepare('SELECT * FROM records ORDER BY kind,id').all(),jobs:db.prepare('SELECT * FROM jobs ORDER BY id').all(),receipts:db.prepare('SELECT * FROM receipts').all()});
  const before=snapshot();db.exec(migrateSql(addition));db.exec(migrateSql(addition));assert.deepEqual(snapshot(),before);
  const head=lane=>{const q=mod.unfinishedStoryHeadQuery(lane),previous=q.replace("CAST(json_extract(ob.data,'$.storyId') AS TEXT)","json_extract(ob.data,'$.storyId')");assert.deepEqual(db.prepare(q).all(),db.prepare(previous).all());return db.prepare(q).get()?.id;};
  for(const phase of ['ready','attention','manual','expired','published']){
   db.prepare("UPDATE records SET data=json_set(data,'$.state.phase',?) WHERE kind='publishing-outbox'").run(phase);
   for(const lane of ['product','guide','gold'])assert.equal(head(lane),lane+'-'+(lane!=='gold'&&['attention','manual','expired'].includes(phase)?'next':'old'));
  }
  const plan=db.prepare('EXPLAIN QUERY PLAN '+mod.unfinishedStoryHeadQuery('product')).all();
  assert.match(JSON.stringify(plan),/publishing_outbox_story_phase/);
  db.prepare("UPDATE jobs SET status='cancelled'").run();assert.equal(head('product'),'product-next');
 } finally {db.close();}
});

test('local D1 row counters measure large reductions on publication history and product candidates',async()=>{
 const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("synthetic fixture")}}',compatibilityDate:'2026-05-15',d1Databases:{DB:'publication-budget-20261217'}});
 try {
  const db=await mf.getD1Database('DB');
  const migrate=async f=>{for(const q of fs.readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint').map(x=>x.trim()).filter(Boolean))await db.prepare(q).run();};
  for(const f of migrations.filter(f=>f!==addition))await migrate(f);
  await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<1000) INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'publishing-outbox','ob-'||n,json_object('storyId','historical-'||n,'state',json_object('phase','published')),n,n FROM seq").run();
  await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<12) INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'story','pending-'||n,json_object('status','published','kind',CASE WHEN n<=6 THEN 'product' ELSE 'guide' END),n,n FROM seq").run();
  await db.prepare("INSERT INTO jobs(id,story_id,stage,status,created_at,updated_at) SELECT 'job-'||id,id,'publish','queued',1,1 FROM records WHERE kind='story'").run();
  await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<518) INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'product','p-'||n,json_object('imageIds',json_array('img-'||n)),n,n FROM seq").run();
  await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<518) INSERT INTO assets(id,mime,bytes,purpose,public,created_at) SELECT 'img-'||n,'image/png',10,'product',1,n FROM seq").run();
  await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<100) INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'product-edition','edition-'||n,CASE WHEN n%2=0 THEN json_object('productId','p-'||n) ELSE json_object('productIds',json_array('p-'||n,'p-'||(n+100),NULL)) END,n,n FROM seq").run();
  const metrics=[];
  for(const lane of ['product','guide']){
   const q=mod.unfinishedStoryHeadQuery(lane),old=await db.prepare(q).all();
   metrics.push({query:lane+'-head',before:old.meta.rows_read,result:old.results,q});
  }
  const old=await db.prepare(previousCandidates).all();
  const fresh=await db.prepare(mod.candidateQuery).all();assert.deepEqual(fresh.results,old.results);
  metrics.push({query:'product-candidates',before:old.meta.rows_read,after:fresh.meta.rows_read});
  const updateOutbox=phase=>db.prepare("UPDATE records SET data=json_set(data,'$.state.phase',?) WHERE kind='publishing-outbox' AND id='ob-1'").bind(phase).run();
  const writeBefore=await updateOutbox('ready');
  await migrate(addition);
  const writeAfter=await updateOutbox('published');
  for(const m of metrics.filter(x=>x.q)){
   const fresh=await db.prepare(m.q).all();assert.deepEqual(fresh.results,m.result);m.after=fresh.meta.rows_read;delete m.q;delete m.result;
  }
  for(const m of metrics){m.reductionPercent=Number((100*(1-m.after/m.before)).toFixed(2));assert.ok(m.after<m.before/10,JSON.stringify(m));}
  const plans={outbox:(await db.prepare('EXPLAIN QUERY PLAN '+mod.unfinishedStoryHeadQuery('product')).all()).results,candidates:(await db.prepare('EXPLAIN QUERY PLAN '+mod.candidateQuery).all()).results};
  assert.match(JSON.stringify(plans.outbox),/publishing_outbox_story_phase/);
  assert.doesNotMatch(JSON.stringify(plans.candidates),/CORRELATED.*SUBQUERY 2/);
  fs.writeFileSync('.sites-runtime/publication-d1-budget.json',JSON.stringify({environment:'Local Miniflare D1 synthetic fixture; not production usage',fixture:{historicalOutboxes:1000,unfinishedPublishJobs:12,products:518,productEditions:100},metrics,indexWriteCost:{before:writeBefore.meta.rows_written,after:writeAfter.meta.rows_written,note:'One synthetic outbox phase update; indexes trade a small write cost for fewer repeated reads.'},plans},null,2));
  console.log('Measured local D1 reads:',JSON.stringify(metrics));
 } finally {await mf.dispose();}
});
