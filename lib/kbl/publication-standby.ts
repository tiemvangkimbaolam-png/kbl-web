import * as S from './store';
import {PUBLICATION_PLATFORMS,PUBLICATION_FORMATS,desiredPublicationChannels,goldFormatFor} from './publication-plan';
import {captionFor} from './social-caption.mjs';
const bucketOf=(kind:string)=>kind==='gold'?'gold':kind==='product'?'product':'editorial';
const labels:Record<string,string>={facebook:'Facebook',instagram:'Instagram',threads:'Threads',youtube:'YouTube',tiktok:'TikTok',telegram:'Telegram',zalo:'Zalo OA'};

// Called only after an owner-authorized OAuth target/bot has been verified.
// The SQL condition prevents concurrent callbacks, duplicate accounts or an
// explicit pause from replacing the operator's selected receiving identity.
export async function enrollPublicationConnection(row:any){
 if(!row?.targetId||row.status!=='connected'||!PUBLICATION_PLATFORMS.includes(row.platform))return false;
 const p=row.platform;
 const result=await S.sql().prepare("UPDATE records SET data=json_set(data,?,?),version=version+1,updated_at=? WHERE kind='settings' AND id='main' AND json_extract(data,?)=1 AND json_extract(data,?) IS NULL AND EXISTS(SELECT 1 FROM records c WHERE c.kind='social-connection' AND c.id=? AND json_extract(c.data,'$.status')='connected' AND json_extract(c.data,'$.targetId')=?)")
  .bind('$.publicationConnections.'+p,row.id,Date.now(),'$.publicationAutomation.'+p,'$.publicationConnections.'+p,row.id,row.targetId).run();
 return result.meta.changes===1;
}

export async function enablePublicationStandby(){
 const cfg=await S.settings(),at=Date.now();
 await S.put('settings','main',{...cfg,publicationEnabled:true,publicationStandbyEnabledAt:cfg.publicationStandbyEnabledAt||at,publicationAutomation:Object.fromEntries(PUBLICATION_PLATFORMS.map(p=>[p,true]))},cfg.version);
 const rows=await S.list('social-connection',100),selected=(await S.settings()).publicationConnections||{};
 for(const p of PUBLICATION_PLATFORMS){
  const ready=rows.filter(c=>c.platform===p&&c.status==='connected'&&c.targetId);
  // Multiple accounts require an explicit choice, unless already selected.
  if(!selected[p]&&ready.length===1)await enrollPublicationConnection(ready[0]);
 }
 return publicationStandbyStatus();
}

// Six bounded pointers: one latest approved image set and narrated video for
// each of gold/product/editorial. Never add unconnected targets to a frozen
// story's required receipts and never invent a publish receipt for standby.
export async function preparePublicationStandby(story:any,write:any,imageIds:string[],videoId?:string){
 if(!(await S.settings()).publicationStandbyEnabledAt)return;
 const group=bucketOf(story.kind),orderedAt=Number(story.editionAt||story.createdAt||0);
 const originals=(story.productSnapshots||[story.productSnapshot]).filter(Boolean).flatMap((p:any)=>p.imageIds||[]);
 for(const [variant,ids] of [['images',imageIds],['video',videoId?[videoId]:[]]] as const){
  if(!ids.length)continue;
  const assets=await Promise.all(ids.map(id=>S.sql().prepare('SELECT id,story_id,mime,purpose FROM assets WHERE id=? AND deleted_at IS NULL').bind(id).first<any>()));
  if(assets.some(a=>!a||(a.story_id!==story.id&&!originals.includes(a.id))||(variant==='video'?a.purpose!=='video-temp':!a.mime.startsWith('image/'))))continue;
  const captions=Object.fromEntries(PUBLICATION_PLATFORMS.map(p=>[p,captionFor(story,write,p)]));
  const data={storyId:story.id,kind:story.kind,variant,assetIds:ids,headline:write.headline,captions,orderedAt,preparedAt:Date.now(),editionAt:story.editionAt||null};
  await S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('publication-prepared',?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at,version=records.version+1 WHERE CAST(json_extract(records.data,'$.orderedAt') AS INTEGER)<? OR (json_extract(records.data,'$.storyId')=? AND json_extract(records.data,'$.assetIds')<>json_extract(excluded.data,'$.assetIds'))")
   .bind(group+':'+variant,JSON.stringify(data),Date.now(),Date.now(),orderedAt,story.id).run();
 }
}

export async function publicationStandbyStatus(){
 const cfg=await S.settings(),desired=desiredPublicationChannels(cfg),connections=await S.list('social-connection',100),prepared=await S.list('publication-prepared',6),publer=await S.get('publer-config','tiktok'),zernio=await S.get('zernio-config','tiktok');
 const ready:any[]=[];
 for(const row of prepared){
  const valid=await Promise.all(row.assetIds.map((id:string)=>S.sql().prepare('SELECT id FROM assets WHERE id=? AND deleted_at IS NULL').bind(id).first()));
  if(valid.every(Boolean))ready.push({kind:bucketOf(row.kind),variant:row.variant,storyId:row.storyId,editionAt:row.editionAt,preparedAt:row.preparedAt});
 }
 return {enabled:!!cfg.publicationStandbyEnabledAt,channels:PUBLICATION_PLATFORMS.map(platform=>{
  const c=connections.find(c=>c.id===cfg.publicationConnections?.[platform]);
  if(platform==='tiktok'&&zernio?.enabled)return{platform,label:labels[platform],status:'active',targetLabel:zernio.accountName||(zernio.username?'@'+zernio.username:null),formats:['video'],goldFormat:'video',prepared:ready.filter(r=>r.variant==='video'),note:'Video local mới tự đăng công khai qua Zernio (miễn phí); chỉ xác nhận khi có link TikTok thật.'};
  if(platform==='tiktok'&&publer?.enabled)return{platform,label:labels[platform],status:'active',targetLabel:publer.accountName||null,formats:['video'],goldFormat:'video',prepared:ready.filter(r=>r.variant==='video'),note:'Video local mới đăng qua Publer; chỉ xác nhận khi có biên nhận TikTok thật.'};
  const status=!desired[platform]?'paused':!c?'waiting-connection':c.status!=='connected'||!c.targetId?'waiting-permission':platform==='tiktok'?'waiting-post-consent':'active';
  return {platform,label:labels[platform],status,targetLabel:c?.targetLabel||null,formats:PUBLICATION_FORMATS[platform],goldFormat:goldFormatFor(platform),prepared:ready.filter(r=>platform==='youtube'||platform==='tiktok'?r.variant==='video':platform==='zalo'?r.variant==='images':true),note:platform==='tiktok'?'Dựng sẵn video; cần xem trước và đồng ý từng bài theo yêu cầu TikTok.':platform==='zalo'?'Bài viết OA; cần quyền nội dung. Không tự gửi broadcast tính phí.':null};
 }),tiktokDeliveries:(await S.list('tiktok-delivery',10)).map(d=>({id:d.id,storyId:d.storyId,status:d.status,reason:d.reason||null,url:d.url||null})),retention:'latest-approved-per-kind-and-format'};
}
