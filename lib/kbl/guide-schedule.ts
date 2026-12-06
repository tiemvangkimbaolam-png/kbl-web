import {CADENCE_POLICY,dueTime,vietnamClock} from './publication-schedule.mjs';
import {GUIDE_POLICY,GUIDE_SCHEDULE_POLICY,GUIDE_DEFAULT_TIMES,GUIDE_TOPICS,selectGuideTopic} from './guide-catalog.mjs';
import {publicationPlan} from './publication-plan';
import {oldestUnfinishedStoryId,UNFINISHED_STORY_WHERE} from './story-order';
import {productFacts} from './product-view.mjs';
import * as S from './store';

const GUIDE_URL='https://tiemvangkimbaolam.id.vn/tin-tuc';

// One-time idempotent migration on live active stores: replace the evening 19:xx
// gold bulletin with the 19:00 Gold Guide & Tips 9:16 video while keeping 08:00 & 13:00 gold.
export async function ensureEveningGuideSchedule(){
 const cfg:any=await S.settings();
 if(!cfg.teamEnabled||!cfg.publicationEnabled||cfg.guideSchedulePolicy===GUIDE_SCHEDULE_POLICY)return cfg;
 const currentGold:string[]=Array.isArray(cfg.goldSchedule)?cfg.goldSchedule:['08:00','13:00'];
 const daytimeGold=currentGold.filter((t:string)=>!/^19:/.test(String(t)));
 const nextGold=daytimeGold.length?daytimeGold:['08:00','13:00'];
 const saved=await S.get('settings','main');
 if(saved){
  await S.put('settings','main',{...saved,goldSchedule:nextGold,guideSchedule:cfg.guideSchedule||GUIDE_DEFAULT_TIMES,autoGuide:cfg.autoGuide!==false,guideSchedulePolicy:GUIDE_SCHEDULE_POLICY},saved.version).catch(()=>{});
 }
 return S.settings();
}

function matchCategory(p:any,cat:string){
 if(p.category===cat)return true;
 if(cat==='lac-vong'&&['lac-tay','vong','lac-vong'].includes(p.category))return true;
 return false;
}

async function pickGuideProducts(preferredCategories:string[]=[]){
 const bound=!!await S.get('pos-binding','main');
 const all=(await S.list('product',5000)).filter((p:any)=>p.published&&p.available&&!p.posMissing&&(!bound||p.source==='pos')&&productFacts(p).imageIds.length>0);
 const chosen:any[]=[];
 const used=new Set<string>();
 for(const cat of preferredCategories){
  const hit=all.find((p:any)=>!used.has(p.id)&&matchCategory(p,cat));
  if(hit){used.add(hit.id);chosen.push(hit);}
  if(chosen.length>=3)break;
 }
 for(const p of all){
  if(chosen.length>=3)break;
  if(!used.has(p.id)){used.add(p.id);chosen.push(p);}
 }
 return chosen.slice(0,3).map((p:any)=>({
  id:p.id,
  sku:p.sku,
  name:p.name,
  purity:String(p.purity||'610').replace(/^9999$/,'999.9'),
  weight:p.weight,
  price:p.price,
  imageIds:[productFacts(p).imageIds[0]]
 }));
}

export async function captureGuideSlot(at=Date.now(),{force=false}:{force?:boolean}={}){
 const cfg:any=await ensureEveningGuideSchedule();
 if(!cfg.teamEnabled||cfg.autoGuide===false)return {waiting:true,reason:'outside-slot-or-paused'};
 const schedule=Array.isArray(cfg.guideSchedule)&&cfg.guideSchedule.length?cfg.guideSchedule:GUIDE_DEFAULT_TIMES;
 const c=vietnamClock(at),due=force?'manual-'+Math.floor(at/60000):dueTime(at,schedule);
 if(!due)return {waiting:true,reason:'outside-slot'};
 const slot='guide:'+c.day+':'+due;
 const existing=await S.sql().prepare('SELECT * FROM editions WHERE id=?').bind(slot).first<any>();
 if(existing?.captured_at!=null)return {captured:true,duplicate:true,storyId:JSON.parse(existing.data).storyId,slot};
 if(await oldestUnfinishedStoryId('guide'))return {waiting:true,reason:'awaiting-guide-completion',slot};
 const cap=await S.sql().prepare("SELECT COUNT(*) n FROM records WHERE kind='story'").first<any>();
 if(Number(cap?.n)>=1000)return {waiting:true,reason:'story-quota',slot};

 // Rotate deterministically by dayIndex, avoiding yesterday's slug if possible.
 let picked=selectGuideTopic(c.dayIndex);
 const lastGuide=await S.sql().prepare("SELECT data FROM records WHERE kind='story' AND json_extract(data,'$.kind')='guide' ORDER BY created_at DESC LIMIT 1").first<any>();
 if(lastGuide&&GUIDE_TOPICS.length>1){
  try{
   const prevSlug=JSON.parse(lastGuide.data)?.guideSpec?.slug;
   if(prevSlug===picked.topic.slug)picked=selectGuideTopic(c.dayIndex+1);
  }catch{}
 }

 const guideProducts=await pickGuideProducts(picked.topic.preferredCategories||[]);
 const storyId=(await S.sha('KBL-GUIDE:'+slot)).slice(0,32),marker=S.id();
 const title='Cẩm nang ngành vàng · '+picked.topic.title;
 const story={
  title,
  topic:picked.topic.summary,
  sourceUrl:GUIDE_URL,
  ...await publicationPlan('guide'),
  status:'working',
  kind:'guide',
  guidePolicy:GUIDE_POLICY,
  editionSlot:slot,
  editionAt:at,
  guideSpec:picked.topic,
  guideProducts
 };
 const research={
  items:[{title,url:GUIDE_URL,excerpt:picked.topic.summary+' Áp dụng tiêu chuẩn cơ sở TCCS 01:2026/KBL tại Tiệm Vàng Kim Bảo Lâm.',publishedAt:new Date(at).toISOString()}],
  evidenceKind:'local-guide-catalog',
  sourceEvidence:[{kind:'local-guide-catalog',verifiedBy:'tccs-01-2026-kbl',url:GUIDE_URL,contentHash:await S.sha(JSON.stringify({spec:picked.topic,products:guideProducts}))}],
  capturedAt:at
 };
 const edition={status:'captured',slot,storyId,captureMarker:marker,topicSlug:picked.topic.slug};
 await S.sql().prepare("INSERT OR IGNORE INTO editions(id,kind,data,created_at) VALUES(?,'guide',?,?)").bind(slot,JSON.stringify({status:'pending',slot}),at).run();
 const guard="EXISTS(SELECT 1 FROM editions WHERE id=? AND json_extract(data,'$.captureMarker')=?)";
 const activeGuard=" AND NOT EXISTS(SELECT 1 FROM records s WHERE "+UNFINISHED_STORY_WHERE+" AND json_extract(s.data,'$.kind')='guide')";
 const saved=await S.sql().batch([
  S.sql().prepare("UPDATE editions SET captured_at=?,data=? WHERE id=? AND kind='guide' AND captured_at IS NULL AND NOT EXISTS(SELECT 1 FROM records WHERE kind='story' AND id=?) AND (SELECT COUNT(*) FROM records WHERE kind='story')<1000"+activeGuard).bind(at,JSON.stringify(edition),slot,storyId),
  S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'story',?,?,?,? WHERE "+guard).bind(storyId,JSON.stringify(story),at,at,slot,marker),
  S.sql().prepare("INSERT INTO jobs(id,story_id,stage,status,owner,result,result_hash,created_at,updated_at) SELECT ?,?,'research','complete','local-guide-catalog',?,?,?,? WHERE "+guard).bind(`KBL-${storyId}-research`,storyId,JSON.stringify(research),await S.sha(JSON.stringify(research)),at,at,slot,marker),
  S.sql().prepare("INSERT INTO jobs(id,story_id,stage,status,created_at,updated_at) SELECT ?,?,'write','queued',?,? WHERE "+guard).bind(`KBL-${storyId}-write`,storyId,at,at,slot,marker)
 ]);
 if(saved[0].meta.changes!==1){
  const live=await S.sql().prepare('SELECT captured_at,data FROM editions WHERE id=?').bind(slot).first<any>();
  return live?.captured_at!=null?{captured:true,duplicate:true,storyId:JSON.parse(live.data).storyId,slot}:{waiting:true,reason:'concurrent-or-quota',slot};
 }
 await S.event('story-created','Đã tạo bản tin Cẩm nang ngành vàng 19:00: '+picked.topic.title,storyId);
 return {captured:true,storyId,slot,topic:picked.topic.slug};
}
