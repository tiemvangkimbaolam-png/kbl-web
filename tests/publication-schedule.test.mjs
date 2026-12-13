import {test,before,beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createRequire} from 'node:module';import {DatabaseSync} from 'node:sqlite';
import {CADENCE_POLICY,GOLD_TIMES,dueTime,productDue} from '../lib/kbl/publication-schedule.mjs';
const {build}=createRequire(fs.realpathSync('node_modules/wrangler/package.json'))('esbuild'),env={};let mod,db;const realFetch=fetch,realNow=Date.now;
const at=Date.parse('2026-11-10T01:00:00Z'),seed=(kind,id,data)=>db.prepare('INSERT INTO records(kind,id,data,created_at,updated_at) VALUES(?,?,?,?,?)').run(kind,id,JSON.stringify(data),at,at);
before(async()=>{globalThis.__CADENCE_ENV=env;await build({stdin:{contents:"export * from './lib/kbl/news-watch';export * from './lib/kbl/gold';export * from './lib/kbl/product-schedule';export * from './lib/kbl/story-order';",resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/test-cadence.mjs',plugins:[{name:'env',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'cadence'}));b.onLoad({filter:/.*/,namespace:'cadence'},()=>({contents:'export const env=globalThis.__CADENCE_ENV;'}));}}]});mod=await import(pathToFileURL(path.resolve('.sites-runtime/test-cadence.mjs')).href);});
beforeEach(()=>{Date.now=()=>at;db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8').replaceAll('--> statement-breakpoint',''));let queue=Promise.resolve();env.DB={prepare(q){let args=[];const s={bind(...p){args=p;return s;},async first(){return db.prepare(q).get(...args)||null;},async all(){return{results:db.prepare(q).all(...args)};},async run(){return{meta:{changes:Number(db.prepare(q).run(...args).changes)}};}};return s;},batch(stmts){const task=queue.then(async()=>{db.exec('BEGIN');try{const out=[];for(const s of stmts)out.push(await s.run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}});queue=task.catch(()=>{});return task;}};seed('settings','main',{teamEnabled:true,autoProducts:true,autoResearch:true,publicationCadence:CADENCE_POLICY,goldSchedule:GOLD_TIMES,publicationConnections:{facebook:'a'.repeat(32),instagram:'b'.repeat(32)},publicationAutomation:{facebook:true,instagram:true},publicationStandbyEnabledAt:1});globalThis.fetch=async()=>{throw Error('offline fixture');};});
afterEach(()=>{globalThis.fetch=realFetch;Date.now=realNow;db.close();});
const xml=(items)=>'<rss><channel>'+items.map(i=>`<item><title><![CDATA[${i.title}]]></title><link>${i.url}</link><pubDate>${new Date(i.date??at).toUTCString()}</pubDate><description>Fixture only</description></item>`).join('')+'</channel></rss>';
test('Vietnam gold windows start only at 08:00,16:00, never pre-slot or an hour late',()=>{
 for(const t of GOLD_TIMES){const [h,m]=t.split(':').map(Number),when=at+(h-8)*3600000+m*60000;assert.equal(dueTime(when,GOLD_TIMES),t);assert.equal(dueTime(when-60000,GOLD_TIMES),null);assert.equal(dueTime(when+15*60000,GOLD_TIMES),null);}
});
test('fixed policy prevents every quote-change/connection follow-up without reading or rewriting held jobs',async()=>{
 seed('story','held',{kind:'gold',status:'working',priceSnapshot:{rows:[{code:'9999',sell:7}]}});
 assert.equal((await mod.captureGoldFollowup(at)).reason,'scheduled-only');assert.equal(db.prepare("SELECT COUNT(*) n FROM records WHERE kind='story'").get().n,1);
});
test('product cadence assigns one channel per slot, never an unconnected channel or duplicate daily slot',async()=>{
 seed('social-connection','a'.repeat(32),{platform:'facebook',status:'connected',targetId:'fixture-page'});seed('social-connection','b'.repeat(32),{platform:'instagram',status:'connected',targetId:'fixture-instagram'});
 const cfg={publicationCadence:CADENCE_POLICY,publicationConnections:{facebook:'x',instagram:'y'},publicationAutomation:{facebook:true,instagram:true}};
 assert.equal(productDue(cfg,at),null);assert.equal(productDue(cfg,at+3600000).platform,'facebook');assert.equal(productDue(cfg,at+2*3600000).platform,'instagram');assert.equal(productDue(cfg,at+3*3600000),null);
 seed('pos-sync','product',{receivedAt:at+3600000});for(let i=0;i<2;i++){const image=String(i+1).repeat(64);seed('product','p'+i,{sku:'FIXTURE'+i,name:'Fixture',source:'pos',published:true,available:true,purity:'610',price:100,weight:1,imageIds:[image]});db.prepare("INSERT INTO assets(id,mime,bytes,purpose,public,created_at) VALUES(?,'image/png',10,'product',1,1)").run(image);}
 const result=await Promise.all([mod.captureProductSlot(at+3600000),mod.captureProductSlot(at+3600000)]);assert(result.some(r=>r.captured));
 const stories=db.prepare("SELECT data FROM records WHERE kind='story'").all().map(r=>JSON.parse(r.data));assert.equal(stories.length,1);assert.equal(stories[0].productSnapshots.length,1);assert.deepEqual(stories[0].platforms,['website','facebook']);assert.equal(db.prepare("SELECT COUNT(*) n FROM records WHERE kind='product-used'").get().n,1);
});
test('rotating products use a stable seven-day cycle and only one 10am channel',()=>{
 const cfg={publicationCadence:CADENCE_POLICY,productCadence:'rotate-daily',publicationConnections:Object.fromEntries(['facebook','instagram','threads','youtube','tiktok','telegram','zalo'].map(p=>[p,'x'])),publicationAutomation:Object.fromEntries(['facebook','instagram','threads','youtube','tiktok','telegram','zalo'].map(p=>[p,true]))};
 assert.equal(new Set(Array.from({length:7},(_,i)=>productDue(cfg,at+2*3600000+i*86400000).platform)).size,7);assert.equal(productDue(cfg,at+3600000),null);
});
test('feed leads reject stale/future/host-injected/nonmarket items and unsafe XML',()=>{
 const rows=mod.newsFeedItems(xml([{title:'Gold fixture',url:'https://www.cnbc.com/gold-fixture.html?utm_source=x'},{title:'Gold fixture',url:'https://evil.example/x'},{title:'Gold VN press blocked',url:'https://vnexpress.net/gold-blocked.html'},{title:'Sports fixture',url:'https://www.cnbc.com/sports.html'},{title:'Gold old',url:'https://www.cnbc.com/old.html',date:at-86400001},{title:'Gold future',url:'https://www.cnbc.com/future.html',date:at+3600000}]),at);
 assert.equal(rows.length,1);assert.equal(rows[0].url,'https://www.cnbc.com/gold-fixture.html');assert.throws(()=>mod.newsFeedItems('<!DOCTYPE x><rss/>',at));
});
test('daily08 summary is idempotent, market leads dedupe across all feeds, no synthetic hourly stories',async()=>{
 globalThis.fetch=async()=>new Response(xml([{title:'Fed interest rate fixture',url:'https://www.federalreserve.gov/newsevents/pressreleases/fixture.htm'}]),{headers:{'content-type':'application/rss+xml'}});
 await Promise.all([mod.scheduleNews(at),mod.scheduleNews(at)]);await mod.scheduleNews(at+300001);
 const rows=db.prepare("SELECT data FROM records WHERE kind='story'").all().map(r=>JSON.parse(r.data));assert.equal(rows.filter(r=>r.newsMode==='daily-digest').length,1);assert.equal(rows.filter(r=>r.newsMode==='market-impact').length,1);
 seed('story','retained-old',{kind:'news',status:'working'});const head=await mod.oldestUnfinishedStoryId('editorial');assert.equal(JSON.parse(db.prepare("SELECT data FROM records WHERE id=?").get(head).data).newsMode,'market-impact');assert.equal(db.prepare("SELECT COUNT(*) n FROM jobs WHERE stage='research'").get().n,2);
});
test('source outages do not become articles, event cap is three per hour and old feed entries never trigger urgent news',async()=>{
 await mod.scheduleNews(at+3600000);assert.equal(db.prepare("SELECT COUNT(*) n FROM records WHERE kind='story'").get().n,0);
 globalThis.fetch=async()=>new Response(xml(Array.from({length:8},(_,i)=>({title:'Gold market fixture'+i,url:'https://www.cnbc.com/fixture-'+i+'.html',date:at+3900000}))),{headers:{'content-type':'text/xml'}});
 await mod.scheduleNews(at+3900000);assert.equal(db.prepare("SELECT COUNT(*) n FROM records WHERE kind='story'").get().n,3);
});
