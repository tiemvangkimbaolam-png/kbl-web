import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

const require = createRequire(fs.realpathSync('node_modules/wrangler/package.json'));
const {build} = require('esbuild');
const {Miniflare} = require('miniflare');
let mod;
const migrations = fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort();
const oldQuery = lane => {
    const scope = lane==='gold'||lane==='product' ? ` AND json_extract(s.data,'$.kind')='${lane}'` : lane==='editorial' ? " AND COALESCE(json_extract(s.data,'$.kind'),'news') NOT IN ('gold','product')" : '';
    return "SELECT s.id FROM records s WHERE s.kind='story' AND (json_extract(s.data,'$.status') IN ('working','waiting-revision') OR (json_extract(s.data,'$.status')='published' AND EXISTS(SELECT 1 FROM jobs j WHERE j.story_id=s.id AND j.stage='publish' AND j.status<>'complete')))"+scope+" ORDER BY CASE WHEN json_extract(s.data,'$.newsMode')='market-impact' THEN 0 WHEN json_extract(s.data,'$.newsMode')='daily-digest' THEN 1 ELSE 2 END,s.created_at,s.id LIMIT 1";
};
before(async()=>{
    await build({stdin:{contents:"export * from './lib/kbl/story-order';",resolveDir:process.cwd(),loader:'ts'},bundle:true,format:'esm',platform:'node',outfile:'.sites-runtime/test-story-read-budget.mjs',plugins:[{name:'env',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const env=globalThis.__STORY_BUDGET_ENV;'}));}}]});
    mod = await import(pathToFileURL(path.resolve('.sites-runtime/test-story-read-budget.mjs')).href);
});

test('queue heads match the original across statuses, lanes, priorities, ties and late publication receipts',()=>{
    const db = new DatabaseSync(':memory:');
    try {
        for(const f of migrations)db.exec(fs.readFileSync('drizzle/'+f,'utf8').replaceAll('--> statement-breakpoint',''));
        const add=db.prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('story',?,?,?,?)");
        const job=db.prepare("INSERT INTO jobs(id,story_id,stage,status,created_at,updated_at) VALUES(?,?,'publish',?,1,1)");
        const statuses=['published','superseded','working','waiting-revision','archived'];
        const kinds=['gold','product','news','outlook',null,undefined];
        for(let i=0;i<360;i++){
            const sid='s'+i.toString().padStart(4,'0');
            const data={status:statuses[i%5],kind:kinds[Math.floor(i/5)%6],newsMode:['market-impact','daily-digest',undefined][Math.floor(i/30)%3]};
            add.run(sid,JSON.stringify(data),i%13,i);
            if(i%5===0&&i%4!==0)job.run('p'+i,sid,['queued','running','attention','complete','canceled'][i%5===0?Math.floor(i/5)%5:0]);
        }
        const verify=()=>{for(const lane of ['gold','product','editorial',undefined])assert.equal(db.prepare(mod.unfinishedStoryHeadQuery(lane)).get()?.id,db.prepare(oldQuery(lane)).get()?.id,'lane '+lane);};
        verify();
        // Fresh reads must immediately observe a new urgent story and its
        // website-only publication, then release it only on publish completion.
        add.run('urgent',JSON.stringify({status:'working',kind:'news',newsMode:'market-impact'}),-10,-10);verify();
        assert.equal(db.prepare(mod.unfinishedStoryHeadQuery('editorial')).get().id,'urgent');
        job.run('urgent-publish','urgent','attention');
        db.prepare("UPDATE records SET data=json_set(data,'$.status','published') WHERE id='urgent'").run();verify();
        assert.equal(db.prepare(mod.unfinishedStoryHeadQuery('editorial')).get().id,'urgent');
        db.prepare("UPDATE jobs SET status='complete' WHERE id='urgent-publish'").run();verify();
        assert.notEqual(db.prepare(mod.unfinishedStoryHeadQuery('editorial')).get()?.id,'urgent');
        db.prepare("DELETE FROM records WHERE kind='story'").run();
        for(const lane of ['gold','product','editorial',undefined])assert.equal(db.prepare(mod.unfinishedStoryHeadQuery(lane)).get(),undefined);
        // A published product story with a parked publishing-outbox (e.g. IG 401 attention)
        // must not freeze subsequent product stories!
        add.run('prod-stuck',JSON.stringify({status:'published',kind:'product'}),1,1);
        job.run('p-stuck','prod-stuck','queued');
        add.run('prod-next',JSON.stringify({status:'working',kind:'product'}),2,2);
        assert.equal(db.prepare(mod.unfinishedStoryHeadQuery('product')).get()?.id,'prod-stuck');
        db.prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('publishing-outbox','ob-1',?,1,1)").run(JSON.stringify({storyId:'prod-stuck',platform:'instagram',state:{phase:'attention',reason:'401'}}));
        assert.equal(db.prepare(mod.unfinishedStoryHeadQuery('product')).get()?.id,'prod-next');
    } finally {db.close();}
});

test('D1 measured reads stay bounded with historical stories and no gold/product work; expiry and queued claims use partial indexes',async()=>{
    const mf = new Miniflare({modules:true,script:'export default {fetch(){return new Response("fixture only")}}',compatibilityDate:'2026-05-15',d1Databases:{DB:'story-read-budget-20261119'}});
    try {
        const db=await mf.getD1Database('DB');
        const migrate=async f=>{for(const q of fs.readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint').map(x=>x.trim()).filter(Boolean))await db.prepare(q).run();};
        for(const f of migrations.filter(f=>f<'0005'))await migrate(f);
        await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<1000) INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'story','history-'||n,json_object('status','published','kind',CASE WHEN n%2=0 THEN 'gold' ELSE 'product' END),n,n FROM seq").run();
        await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<94) INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'story','news-'||n,json_object('status','working','kind','news'),n,n FROM seq").run();
        await db.prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<1000) INSERT INTO jobs(id,story_id,stage,status,created_at,updated_at) SELECT 'j'||n,'history-'||n,'publish','complete',n,n FROM seq").run();
        const metrics=[];
        for(const lane of ['gold','product','editorial']){const old=await db.prepare(oldQuery(lane)).all();metrics.push({lane,before:old.meta.rows_read,oldResult:old.results});}
        for(const f of migrations.filter(f=>f>='0005'))await migrate(f);
        for(const m of metrics){const fresh=await db.prepare(mod.unfinishedStoryHeadQuery(m.lane)).all();m.after=fresh.meta.rows_read;assert.deepEqual(fresh.results,m.oldResult);assert.ok(m.after<m.before/10,JSON.stringify(m));delete m.oldResult;}
        const plans={
            head:(await db.prepare('EXPLAIN QUERY PLAN '+mod.unfinishedStoryHeadQuery('editorial')).all()).results,
            claim:(await db.prepare("EXPLAIN QUERY PLAN SELECT id,story_id FROM jobs WHERE stage='publish' AND status='queued' ORDER BY created_at LIMIT 100").all()).results,
            expiry:(await db.prepare("EXPLAIN QUERY PLAN UPDATE editions SET data=json_set(data,'$.status','missed') WHERE kind='gold' AND captured_at IS NULL AND json_extract(data,'$.status')='awaiting-price' AND created_at<1000").all()).results
        };
        assert.match(JSON.stringify(plans.claim),/jobs_queued_stage/);
        assert.match(JSON.stringify(plans.expiry),/gold_awaiting_expiry/);
        fs.mkdirSync('.sites-runtime',{recursive:true});
        fs.writeFileSync('.sites-runtime/story-read-budget.json',JSON.stringify({environment:'Local Miniflare D1, synthetic data; not production usage',metrics,plans},null,2));
        console.log('Measured D1 reads:',JSON.stringify(metrics));
    } finally {await mf.dispose();}
});
