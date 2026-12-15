import * as S from './store';
import {socialCredentials} from './social';
import {publishSocialStory} from './publishing';
import {providerRequest} from './publishing-core.mjs';
import {productsOf} from './social-caption.mjs';
import {productPhotoHoldKey} from './product-batch.mjs';
const fail=(message:string,status=409)=>{throw Object.assign(Error(message),{status});};
const PRIVACY=['PUBLIC_TO_EVERYONE','MUTUAL_FOLLOW_FRIENDS','FOLLOWER_OF_CREATOR','SELF_ONLY'];
async function receiver(){
 if((await S.get('zernio-config','tiktok'))?.enabled)fail('TikTok đang nhận video mới qua Zernio; không gửi thêm bằng luồng trực tiếp.');
 if((await S.get('publer-config','tiktok'))?.enabled)fail('TikTok đang nhận video mới qua Publer; không gửi thêm bằng luồng trực tiếp.');
 const cfg=await S.settings(),id=cfg.publicationConnections?.tiktok;
 if(!cfg.publicationEnabled||!cfg.publicationAutomation?.tiktok||!id)fail('Kết nối và bật nhận bài TikTok trước.');
 const auth=await socialCredentials(id);if(auth.connection.platform!=='tiktok'||!auth.connection.targetId)fail('Chưa có đúng tài khoản TikTok.');return auth;
}
async function candidate(kind:string){
 if(!['gold','product','editorial'].includes(kind))fail('Chọn bảng giá, sản phẩm hoặc tin thị trường.',400);
 const prepared=await S.get('publication-prepared',kind+':video');if(!prepared)fail('Chưa có video đã duyệt/dựng cho mục này.');
 const story=await S.get('story',prepared.storyId),assetId=prepared.assetIds?.[0];
 const asset=assetId&&await S.sql().prepare("SELECT id FROM assets WHERE id=? AND story_id=? AND purpose='video-temp' AND deleted_at IS NULL").bind(assetId,prepared.storyId).first();
 const job=await S.sql().prepare("SELECT result FROM jobs WHERE story_id=? AND stage='render' AND status='complete'").bind(prepared.storyId).first<any>();
 const render=JSON.parse(job?.result||'{}');
 if(!story||!asset||render.videoId!==assetId||!Number.isFinite(render.duration))fail('Video chưa đủ biên nhận dựng.');
 const reviews=(await S.sql().prepare("SELECT stage,result FROM jobs WHERE story_id=? AND stage IN ('review','image-review') AND status='complete'").bind(story.id).all<any>()).results;
 if(!['review','image-review'].every(stage=>reviews.some(r=>r.stage===stage&&JSON.parse(r.result||'{}').approved===true)))fail('Video chưa đủ hai lượt duyệt.');
 if(kind==='gold'&&Date.now()-Number(story.editionAt)>300000)fail('Bảng giá đã quá 5 phút. Chờ worker dựng bản giá POS mới trước khi duyệt.');
 if(kind==='editorial'&&Date.now()-Number(story.editionAt||story.createdAt)>86400000)fail('Bản tin này đã quá 24 giờ; chờ nội dung mới được duyệt.');
 if(kind==='product')for(const p of productsOf(story)){
  const current=await S.get('product',p.id),held=await S.get('product-photo-hold',productPhotoHoldKey(p.id,p.imageIds[0]));
  if(held||!current?.published||!current.available||current.posMissing||!current.imageIds?.includes(p.imageIds[0]))fail('Sản phẩm/ảnh không còn đủ điều kiện đăng.');
 }
 return {prepared,story,assetId,render};
}
export async function previewTikTok(kind:string,owner:string){
 const auth=await receiver(),c=await candidate(kind),connectionId=auth.connection.id,key=await S.sha(c.story.id+':tiktok:'+connectionId);
 if(await S.get('tiktok-delivery',key))fail('Video này đã có lượt duyệt. Đối soát lượt đang giữ, không gửi trùng.');
 const info=await providerRequest('https://open.tiktokapis.com/v2/post/publish/creator_info/query/',{method:'POST',headers:{Authorization:'Bearer '+auth.tokens.accessToken,'Content-Type':'application/json'},body:'{}'});
 if(info.error?.code!=='ok'||!info.data?.creator_username)fail('TikTok chưa xác nhận quyền đăng của tài khoản.');
 const d=info.data,privacy=Array.isArray(d.privacy_level_options)?d.privacy_level_options.filter((p:string)=>PRIVACY.includes(p)):[];
 if(!privacy.length||!Number.isFinite(d.max_video_post_duration_sec)||c.render.duration>d.max_video_post_duration_sec)fail('Video vượt quyền hoặc độ dài TikTok cho phép.');
 const creator={username:d.creator_username,nickname:String(d.creator_nickname||d.creator_username),privacy,commentDisabled:d.comment_disabled===true,duetDisabled:d.duet_disabled===true,stitchDisabled:d.stitch_disabled===true,maxDuration:d.max_video_post_duration_sec};
 const token=S.randomToken(),at=Date.now(),expiresAt=at+300000;
 await S.sql().prepare("DELETE FROM records WHERE kind='tiktok-preview' AND updated_at<?").bind(at-300000).run();
 await S.put('tiktok-preview',await S.sha(token),{owner,key,kind,connectionId,targetId:auth.connection.targetId,storyId:c.story.id,assetId:c.assetId,creator,expiresAt});
 return {token,expiresAt,creator,kind,storyId:c.story.id,editionAt:c.story.editionAt,headline:c.prepared.headline,caption:c.prepared.captions.tiktok,videoUrl:'/api/media/'+c.assetId,duration:c.render.duration};
}
export async function approveTikTok(input:any,owner:string){
 if(typeof input.token!=='string'||!/^[a-f0-9]{64}$/.test(input.token)||input.consent!==true)fail('Cần xem trước và xác nhận gửi video này.',400);
 const nonce=await S.sha(input.token),preview=await S.get('tiktok-preview',nonce);
 if(!preview||preview.owner!==owner||preview.expiresAt<Date.now())fail('Màn xem trước hết hạn hoặc không thuộc phiên này. Mở lại để duyệt.');
 const auth=await receiver(),c=await candidate(preview.kind);
 if(auth.connection.id!==preview.connectionId||auth.connection.targetId!==preview.targetId||c.story.id!==preview.storyId||c.assetId!==preview.assetId)fail('Tài khoản hoặc bản video đã đổi. Xem trước lại.');
 if(!preview.creator.privacy.includes(input.privacy)||typeof input.caption!=='string'||input.caption.length>2200||!input.caption.trim())fail('Chọn quyền riêng tư hợp lệ và caption tối đa 2200 ký tự.',400);
 if(input.disclosure===true&&input.brandOrganic!==true&&input.brandContent!==true)fail('Chọn hình thức quảng bá cho video.',400);
 if(input.brandContent===true&&input.privacy==='SELF_ONLY')fail('Nội dung hợp tác thương hiệu không thể chỉ mình tôi.',400);
 if((await S.sql().prepare("SELECT COUNT(*) n FROM records WHERE kind='tiktok-delivery' AND json_extract(data,'$.status')<>'complete'").first<any>()).n>=10)fail('Đang giữ đủ 10 lượt TikTok; cần đối soát các lượt trước.');
 const options={consented:true,privacy:input.privacy,duration:c.render.duration,disableComment:preview.creator.commentDisabled||input.allowComment!==true,disableDuet:preview.creator.duetDisabled||input.allowDuet!==true,disableStitch:preview.creator.stitchDisabled||input.allowStitch!==true,brandOrganic:input.brandOrganic===true,brandContent:input.brandContent===true,isAigc:input.isAigc===true,username:preview.creator.username};
 const at=Date.now(),data={storyId:c.story.id,connectionId:auth.connection.id,targetId:auth.connection.targetId,assetId:c.assetId,headline:c.prepared.headline,caption:input.caption,options,consentedAt:at,consentExpiresAt:at+300000,status:'queued',kind:preview.kind};
 const saved=await S.sql().prepare("INSERT OR IGNORE INTO records(kind,id,data,created_at,updated_at) SELECT 'tiktok-delivery',?,?,?,? WHERE (SELECT COUNT(*) FROM records WHERE kind='tiktok-delivery' AND json_extract(data,'$.status')<>'complete')<10 AND EXISTS(SELECT 1 FROM records WHERE kind='tiktok-preview' AND id=? AND json_extract(data,'$.owner')=? AND json_extract(data,'$.expiresAt')>=?)").bind(preview.key,JSON.stringify(data),at,at,nonce,owner,at).run();
 if(!saved.meta.changes&&!await S.get('tiktok-delivery',preview.key))fail('Lượt duyệt đã đổi hoặc hàng đợi đầy; tải lại trạng thái.');
 await S.sql().prepare("DELETE FROM records WHERE kind='tiktok-preview' AND id=?").bind(nonce).run();
 return {ok:true,message:'Đã giữ đúng video và lựa chọn của ông. Hệ thống gửi lượt này và chờ TikTok xác nhận; không tự gửi lại khi chưa rõ kết quả.'};
}
export async function processTikTokDeliveries(origin:string){
 if(!(await S.settings()).publicationEnabled)return;
 const rows=(await S.sql().prepare("SELECT id,data,version FROM records WHERE kind='tiktok-delivery' AND json_extract(data,'$.status')='queued' ORDER BY created_at LIMIT 3").all<any>()).results;
 for(const r of rows){const d=JSON.parse(r.data);
  try{
   const result=await publishSocialStory(d.storyId,'tiktok',d.connectionId,{origin,videoId:d.assetId,headline:d.headline,caption:d.caption,variant:'video'});
   const status=result.published?'complete':['attention','manual'].includes(result.status)?result.status:'queued';
   await S.put('tiktok-delivery',r.id,{...d,status,...(result.published?{url:result.url,externalId:result.externalId}:{}),reason:result.reason||null},r.version);
  }catch{ /* Read/transport errors retain the original outbox, consent and lease. */ }
 }
}
