import {socialEnvironment} from './social-config';
import { env } from 'cloudflare:workers';
import * as S from './store';
import { socialCredentials,inspectFacebookConnection } from './social';
import { advancePublication, providerRequest, publicationContent,recoverableFacebookDraft,publicationPermalink } from './publishing-core.mjs';

type Variant='images'|'video';
type PublicationInput={origin:string,videoId:string,headline:string,caption:string,legacyCaption?:string,imageIds?:string[],variant?:Variant,mediaType?:string};

export async function servePublishingMedia(token:string,headOnly=false) {
 if(!/^[a-f0-9]{64}$/.test(token))return new Response('Not found',{status:404});
 const grant=await S.get('publishing-media',await S.sha(token));
 if(!grant||grant.expiresAt<Date.now())return new Response('Not found',{status:404});
 const asset=await S.sql().prepare('SELECT * FROM assets WHERE id=? AND deleted_at IS NULL').bind(grant.assetId).first<any>();
 if(!asset||!['video-temp','social-card','news-image','product'].includes(asset.purpose))return new Response('Not found',{status:404});
 if(!env.BUCKET)return new Response('Unavailable',{status:503});
 const headers={'Content-Type':asset.mime,'Content-Length':String(asset.bytes),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
 if(headOnly){const info=await env.BUCKET.head(asset!.id);if(!info)return new Response('Not found',{status:404});return new Response(null,{headers});}
 const object=await env.BUCKET.get(asset!.id);if(!object)return new Response('Not found',{status:404});
 return new Response(object.body,{headers});
}
export async function publishSocialStory(storyId:string,platform:string,connectionId:string,input:PublicationInput) {
 const at=Date.now(),variant:Variant=input.variant==='images'?'images':'video',base=new URL(input.origin);
 // Video keeps the pre-variant outbox key so an interrupted upload is still
 // reconciled instead of being posted a second time.
 const key=await S.sha(storyId+':'+platform+':'+connectionId+(variant==='images'?':images':''));
 if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/')throw Error('Cần origin HTTPS của website.');
 const story=await S.get('story',storyId),delivery=platform==='tiktok'?await S.get('tiktok-delivery',key):null,cfg=await S.settings();
 const consented=delivery?.storyId===storyId&&delivery.connectionId===connectionId&&delivery.assetId===input.videoId&&delivery.caption===input.caption&&delivery.options?.consented===true;
 if(story?.publicationStopped===true||(!story?.platforms?.includes(platform)&&!consented)||!cfg.publicationEnabled)return{waiting:true,status:'disabled'};
 const receiptId=storyId+':'+platform+':'+variant,receipt=await S.sql().prepare('SELECT external_id,url FROM receipts WHERE id=?').bind(receiptId).first<any>();if(receipt)return{published:true,status:'published',externalId:receipt.external_id,url:receipt.url};
 const legacy=await S.sql().prepare('SELECT external_id,url FROM receipts WHERE id=?').bind(storyId+':'+platform).first<any>();if(legacy)return{published:true,status:'published',externalId:legacy.external_id,url:legacy.url};
 const lock=await S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('publishing-lock',?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at WHERE CAST(records.data AS INTEGER)<? RETURNING id").bind(key,String(at+90000),at,at,at).first();if(!lock)return{waiting:true,status:'busy'};
 try{
  const saved=await S.get('publishing-outbox',key),state:any=saved?.state||{phase:'ready'};
  // A held mutation needs reconciliation, not identical writes/provider checks
  // every cron minute. Preserve its original checkpoint until explicit repair.
  if(['attention','manual','expired'].includes(state.phase))return{waiting:true,status:state.phase,reason:state.reason,variant};
  if(platform==='tiktok'){
   if(!['uploaded','session','sending','published'].includes(state.phase)&&(!consented||delivery.consentExpiresAt<at))return{waiting:true,status:'manual',reason:'Cần xem trước, chọn quyền riêng tư và đồng ý còn hiệu lực cho video TikTok này.',variant};
   if(consented&&(cfg.publicationConnections?.tiktok!==connectionId||cfg.publicationAutomation?.tiktok!==true))return{waiting:true,status:'disabled',variant};
  }
  const modernFingerprint=await S.sha(JSON.stringify({storyId,platform,connectionId,videoId:input.videoId,headline:input.headline,caption:input.caption,imageIds:input.imageIds||[],mediaType:variant}));
  const legacyFingerprint=await S.sha(JSON.stringify({storyId,platform,connectionId,videoId:input.videoId,headline:input.headline,caption:input.legacyCaption??input.caption}));
  const resolved=publicationContent(saved,input as any,modernFingerprint,legacyFingerprint),fingerprint=resolved.fingerprint,formatVersion=resolved.formatVersion;input=resolved.input as PublicationInput;
 const imageMode=variant==='images';const asset=imageMode?null:await S.sql().prepare("SELECT * FROM assets WHERE id=? AND story_id=? AND purpose='video-temp' AND deleted_at IS NULL").bind(input.videoId,storyId).first<any>();if(!imageMode&&!asset)throw Error('Không có video đúng hồ sơ.');

  const auth=await socialCredentials(connectionId);if(auth.connection.platform!==platform||!auth.connection.targetId)throw Error('Kết nối chưa chọn đúng tài khoản nhận.');
  if(consented&&auth.connection.targetId!==delivery.targetId)throw Error('Đích TikTok đã đổi sau khi duyệt; giữ lượt gốc để đối soát.');
  let mediaUrl=saved?.mediaUrl;
  if(!imageMode&&!mediaUrl&&['facebook','instagram','threads','tiktok'].includes(platform)){
   const token=S.randomToken();mediaUrl=base.origin+'/api/publishing-media/'+token;
   await S.put('publishing-media',await S.sha(token),{assetId:asset!.id,storyId,expiresAt:at+259200000});
  }
  let imageUrls=saved?.imageUrls;
  if(imageMode&&!imageUrls){imageUrls=[];for(const id of input.imageIds||[]){const a=await S.sql().prepare("SELECT * FROM assets WHERE id=? AND deleted_at IS NULL AND mime IN ('image/png','image/jpeg','image/webp')").bind(id).first<any>();const originals=(story.productSnapshots||[story.productSnapshot]).filter(Boolean).flatMap((p:any)=>p.imageIds||[]);if(!a||(a.story_id!==storyId&&!originals.includes(id)))throw Error('Ảnh không thuộc hồ sơ đã duyệt.');if(platform==='zalo'&&a.bytes>1000000)throw Error('Ảnh bài viết Zalo OA cần dưới 1 MB; giữ nguyên bản để xử lý, chưa gửi.');const token=S.randomToken();await S.put('publishing-media',await S.sha(token),{assetId:id,storyId,expiresAt:at+259200000});imageUrls.push(base.origin+'/api/publishing-media/'+token);}}
  const checkpoint=async(next:any)=>{await S.put('publishing-outbox',key,{storyId,platform,connectionId,variant,fingerprint,formatVersion,mediaUrl,imageUrls,state:next});};
  await checkpoint(state);
  const authToken=auth.selected?.accessToken||auth.tokens.accessToken;
  const upload=async(url:string,bytes:Uint8Array,headers:Record<string,string>)=>{const r=await fetch(url,{method:'PUT',headers,body:bytes as any,redirect:'manual',signal:AbortSignal.timeout(120000)});return{status:r.status};};
  const next=await advancePublication(state,{...input,platform,token:authToken,targetId:auth.connection.targetId,graphVersion:(await socialEnvironment()).KBL_META_GRAPH_VERSION,mediaUrl,imageUrls,variant,mediaType:variant,...(story.newsEditorialPolicy==='gold-newsroom-v1'&&story.newsExpiresAt?{expiresAt:story.newsExpiresAt}:{}),...(consented?{tiktokOptions:delivery.options}:{})},{checkpoint,now:Date.now,request:providerRequest,upload,readVideo:async()=>{if(!env.BUCKET)throw Error('Kho media chưa kết nối.');const obj=await env.BUCKET.get(asset!.id);if(!obj)throw Error('Không đọc được video.');return new Uint8Array(await obj.arrayBuffer());}});
  if(next.phase==='published'){
   await S.sql().prepare('INSERT OR IGNORE INTO receipts(id,story_id,platform,variant,external_id,url,at) VALUES(?,?,?,?,?,?,?)').bind(receiptId,storyId,platform,variant,next.externalId,next.url,Date.now()).run();
   return{published:true,status:'published',externalId:next.externalId,url:next.url,variant};
  }
  return{waiting:true,status:next.phase,reason:next.reason,variant};
 }finally{await S.sql().prepare("DELETE FROM records WHERE kind='publishing-lock' AND id=?").bind(key).run();}
}
export async function publishingStatus(){return(await S.list('publishing-outbox',100)).map((r:any)=>({id:r.id,storyId:r.storyId,platform:r.platform,connectionId:r.connectionId,variant:r.variant||r.state?.variant||'video',status:r.state?.phase,reason:r.state?.reason,externalId:r.state?.externalId,url:publicationPermalink(r.platform,r.state?.url),updatedAt:r.updatedAt}));}
export async function inspectPublication(id:string,recover=false){
 if(!/^[a-f0-9]{64}$/.test(id))throw Error('Mã xuất bản không hợp lệ.');
 const saved=await S.get('publishing-outbox',id);if(!saved)throw Error('Không tìm thấy lượt xuất bản.');
 const story=await S.get('story',saved.storyId),eligible=recoverableFacebookDraft(saved,story),health=await inspectFacebookConnection(saved.connectionId,saved.state?.publishedId||saved.state?.externalId);
 if(!recover||!eligible||!health.ok)return{...health,recovered:false,recoverableDraft:eligible,message:health.message+(saved.state?.phase==='published'?'':eligible?' Lượt cũ chỉ đến bước ảnh nháp; chưa gọi đăng công khai.':' Giữ nguyên lượt để đối soát, chưa gửi lại.')};
 const at=Date.now(),lock=await S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('publishing-lock',?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at WHERE CAST(records.data AS INTEGER)<? RETURNING id").bind(id,String(at+90000),at,at,at).first();
 if(!lock)return{...health,recovered:false,message:'Lượt đang được xử lý, chưa thay đổi.'};
 try{
  const fresh=await S.get('publishing-outbox',id);if(!recoverableFacebookDraft(fresh,story))return{...health,recovered:false,message:'Trạng thái đã đổi; giữ lượt hiện tại.'};
  // Refresh only the expired read grant, not the frozen asset or caption.
  const image=await S.sql().prepare("SELECT result FROM jobs WHERE story_id=? AND stage='image' AND status='complete'").bind(saved.storyId).first<any>();
  const assetId=JSON.parse(image?.result||'{}').rows?.[0]?.assetId;
  const asset=assetId&&await S.sql().prepare("SELECT id FROM assets WHERE id=? AND story_id=? AND purpose='news-image' AND deleted_at IS NULL").bind(assetId,saved.storyId).first<any>();
  if(!asset)throw Error('Không còn ảnh local đã chốt; giữ lượt cũ.');
  const oldURL=new URL(fresh.imageUrls[0]),token=S.randomToken();if(oldURL.protocol!=='https:'||!oldURL.pathname.startsWith('/api/publishing-media/'))throw Error('Địa chỉ media cũ không hợp lệ.');
  const previousGrant=await S.get('publishing-media',await S.sha(oldURL.pathname.split('/').at(-1)!));if(previousGrant?.assetId!==assetId||previousGrant.storyId!==saved.storyId)throw Error('Ảnh không trùng quyền đọc cũ; giữ lượt để đối soát.');
  await S.put('publishing-media',await S.sha(token),{assetId,storyId:saved.storyId,expiresAt:at+259200000});
  const prior={...fresh.state};await S.put('publishing-outbox',id,{...fresh,imageUrls:[oldURL.origin+'/api/publishing-media/'+token],state:{phase:'ready',photoIds:[],draftRecovery:{at,previous:prior,proof:'facebook-v2-single-unpublished-photo-before-feed',healthCheckedAt:health.checkedAt}}},fresh.version);
  await S.event('publication-draft-recovered','Giữ bằng chứng ảnh nháp chưa rõ kết quả; xác nhận chưa đến bước đăng công khai, khôi phục ảnh local đã chốt.',saved.storyId);
  return{...health,recovered:true,message:'Đã khôi phục bước ảnh nháp, giữ nguyên giá và thời gian cũ. Chờ biên nhận Facebook trước bản tiếp theo.'};
 }finally{await S.sql().prepare("DELETE FROM records WHERE kind='publishing-lock' AND id=? AND data=?").bind(id,String(at+90000)).run();}
}
