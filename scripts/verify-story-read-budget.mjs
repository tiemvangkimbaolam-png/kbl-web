// Owner-authorized read-only production check. Does not read customer records,
// change jobs, force cron, publish posts or inspect authentication credentials.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(fs.realpathSync('node_modules/wrangler/package.json'));
const {build}=require('esbuild');
await build({stdin:{contents:"export {unfinishedStoryHeadQuery} from './lib/kbl/story-order';",resolveDir:process.cwd(),loader:'ts'},bundle:true,format:'esm',platform:'node',outfile:'.sites-runtime/read-budget-builder.mjs',external:['cloudflare:workers']});
// The tiny bundle imports cloudflare:workers via store. Replace only that import
// in the temporary artifact; no database accessor is invoked by the SQL builder.
const temp='.sites-runtime/read-budget-builder.mjs';
fs.writeFileSync(temp,fs.readFileSync(temp,'utf8').replace(/import \{ env \} from "cloudflare:workers";/,'const env={};'));
const {unfinishedStoryHeadQuery}=await import(pathToFileURL(path.resolve(temp)).href);
const original=lane=>{
 const scope=lane==='editorial'?" AND COALESCE(json_extract(s.data,'$.kind'),'news') NOT IN ('gold','product')":` AND json_extract(s.data,'$.kind')='${lane}'`;
 return "SELECT s.id FROM records s WHERE s.kind='story' AND (json_extract(s.data,'$.status') IN ('working','waiting-revision') OR (json_extract(s.data,'$.status')='published' AND EXISTS(SELECT 1 FROM jobs j WHERE j.story_id=s.id AND j.stage='publish' AND j.status<>'complete')))"+scope+" ORDER BY CASE WHEN json_extract(s.data,'$.newsMode')='market-impact' THEN 0 WHEN json_extract(s.data,'$.newsMode')='daily-digest' THEN 1 ELSE 2 END,s.created_at,s.id LIMIT 1";
};
const lanes=['gold','product','editorial'];
const query=lanes.flatMap(lane=>[original(lane),unfinishedStoryHeadQuery(lane),original(lane)]).join(';\n')+';';
const result=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--remote','--config','wrangler.cloudflare.json','--command',query,'--json'],{encoding:'utf8',maxBuffer:4*1024*1024});
if(result.status!==0)throw Error('Read-only verification failed: '+result.stderr.slice(-1000));
const raw=JSON.parse(result.stdout),metrics=lanes.map((lane,i)=>{
 const [old,fresh,again]=raw.slice(i*3,i*3+3);
 const same=JSON.stringify(old.results)===JSON.stringify(fresh.results)&&JSON.stringify(old.results)===JSON.stringify(again.results);
 return {lane,sameQueueHead:same,beforeRowsRead:old.meta.rows_read,afterRowsRead:fresh.meta.rows_read,matchedCount:fresh.results.length,rowsWritten:fresh.meta.rows_written};
});
const publicResponses=[];
for(const route of ['health','public/prices']){
 const response=await fetch('https://tiemvangkimbaolam.id.vn/api/'+route,{signal:AbortSignal.timeout(15000)});
 const data=await response.json();
 publicResponses.push(route==='health'?{route,status:response.status,ok:data.ok,database:data.database,files:data.files}:{route,status:response.status,priceSource:data.priceSource,sourceAt:data.sourceAt,stale:data.stale,rows:data.prices?.length,sourceTimestamp:new Date(data.sourceAt).toISOString()});
}
const report={environment:'Actual production D1, read-only measured queries; same-account OAuth via Wrangler',checkedAt:new Date().toISOString(),workerVersion:'769f1ef5-ef18-4ecb-bacd-ada3f95f5942',previousVersion:'8b96099f-e15e-4a05-b666-20981c1fcd25',migration:'0005_story_lane_read_budget.sql',metrics,publicResponses,mutatedCustomerOrJobData:false};
fs.writeFileSync('.sites-runtime/story-read-budget-production.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(metrics.some(m=>!m.sameQueueHead||m.rowsWritten!==0)||publicResponses.some(r=>r.status!==200))process.exitCode=1;
