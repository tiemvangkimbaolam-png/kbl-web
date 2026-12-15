import {sql} from './store';
import {publicationVariants, PUBLICATION_PLATFORMS} from './publication-plan';
const HASH=/^[a-f0-9]{64}$/;
const parse=(s:any)=>{try{return typeof s==='string'?JSON.parse(s):s;}catch{return null;}};
export function retentionDecision(workerId:string,story:any,jobs:any[],receipts:any[],holds:any[],at=Date.now()) {
 const id=story?.id, no=(reason:string)=>({storyId:id,eligible:false,reason});
 if(!id||story.publicationStopped===true)return no('story-held');
 const render=jobs.find(j=>j.stage==='render');
 if(!render||render.owner!==workerId||render.status!=='complete')return no('render-unconfirmed');
 const result=parse(render.result);
 if(!HASH.test(result?.videoId||''))return no('video-unconfirmed');
 if(jobs.some(j=>!['complete','canceled','cancelled'].includes(j.status)))return no('job-unsettled');
 const platforms=story.platforms;
 if(!Array.isArray(platforms)||!platforms.length||!platforms.includes('website')||platforms.some(p=>p!=='website'&&!PUBLICATION_PLATFORMS.includes(p)))return no('plan-unconfirmed');
 const valid=(r:any)=>typeof r.external_id==='string'&&r.external_id.trim()&&typeof r.url==='string'&&
  (/^https:\/\//.test(r.url)||(r.platform==='website'&&r.external_id===id&&r.url==='/tin-tuc/'+id));
 for(const platform of platforms){
  const variants=platform==='website'?['article']:publicationVariants(story,platform);
  if(!variants.length)return no('format-unconfirmed');
  for(const variant of variants)if(!receipts.some(r=>r.platform===platform&&valid(r)&&(platform==='website'||r.variant===variant)))return no('receipt-missing');
 }
 for(const h of holds){const v=parse(h.data);if(!v)return no('delivery-unconfirmed');
  if(h.kind==='publication-prepared'&&v.variant==='video')return no('prepared-video');
  if(h.kind==='publishing-outbox'&&v.state?.phase!=='published')return no('delivery-unsettled');
  if(h.kind==='tiktok-delivery'&&v.status!=='complete')return no('delivery-unsettled');
  if(h.kind==='publer-delivery'&&!['complete','expired'].includes(v.state?.phase))return no('delivery-unsettled');
  if(h.kind==='zernio-delivery'&&!['complete','expired'].includes(v.state?.phase))return no('delivery-unsettled');
 }
 return {storyId:id,eligible:true,checkedAt:at,render:{jobId:render.id,videoId:result.videoId},receiptCount:receipts.filter(valid).length,platforms};
}
export async function localRetentionStatus(workerId:string,ids:string[]) {
 if(!Array.isArray(ids)||!ids.length||ids.length>10||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)))throw Object.assign(Error('Danh sách hồ sơ dọn chưa hợp lệ.'),{status:400});
 const values=JSON.stringify(ids),db=sql();
 // One bounded read-only batch; never accepts a deletion path or changes a job.
 const [stories,jobs,receipts,holds]=await db.batch([
  db.prepare("SELECT id,data FROM records WHERE kind='story' AND id IN (SELECT value FROM json_each(?))").bind(values),
  db.prepare('SELECT id,story_id,stage,status,owner,result FROM jobs WHERE story_id IN (SELECT value FROM json_each(?))').bind(values),
  db.prepare('SELECT story_id,platform,variant,external_id,url FROM receipts WHERE story_id IN (SELECT value FROM json_each(?))').bind(values),
  db.prepare("SELECT kind,data,json_extract(data,'$.storyId') story_id FROM records WHERE kind IN ('publication-prepared','publishing-outbox','publer-delivery','zernio-delivery','tiktok-delivery') AND json_extract(data,'$.storyId') IN (SELECT value FROM json_each(?))").bind(values)
 ]);
 const at=Date.now();return {protocol:'kbl-local-cleanup-v1',at,stories:ids.map(id=>{const raw=stories.results.find((s:any)=>s.id===id),story=raw?{...parse(raw.data),id}:null;
  if(!story)return {storyId:id,eligible:false,reason:'story-unconfirmed'};
  return retentionDecision(workerId,story,jobs.results.filter((j:any)=>j.story_id===id),receipts.results.filter((r:any)=>r.story_id===id),holds.results.filter((h:any)=>h.story_id===id),at);
 })};
}
