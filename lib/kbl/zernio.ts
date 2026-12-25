import {env} from 'cloudflare:workers';
import * as S from './store';
import {seal,unseal} from './social-core.mjs';
import {zernioRequest,zernioId,zernioCandidate,advanceZernio} from './zernio-core.mjs';
import {productsOf} from './social-caption.mjs';
import {productPhotoHoldKey} from './product-batch.mjs';

const key=()=>{const e=env as any;return e.KBL_SOCIAL_ENCRYPTION_KEY||e.KBL_PRICE_ENCRYPTION_KEY;};
const fail=(m:string)=>{throw Object.assign(Error(m),{status:409});};
const terminal=['complete','expired'];
const ALLOWED_KINDS=['gold','product','news','outlook','guide'];

async function credentials(){
 const c=await S.get('zernio-config','tiktok');
 if(!c?.vault)return null;
 return {...c,...await unseal(c.vault,key(),'kbl-zernio:tiktok')};
}
const headers=(c:any)=>({Authorization:'Bearer '+c.apiKey,Accept:'application/json'});

async function accounts(c:any){
 const res=await zernioRequest('/accounts',{headers:headers(c)});
 const rows=Array.isArray(res?.data)?res.data:Array.isArray(res?.accounts)?res.accounts:null;
 if(!Array.isArray(rows))fail('Zernio chưa trả danh sách tài khoản.');
 return rows.filter((r:any)=>r?.platform==='tiktok'&&zernioId(r.id)).map((r:any)=>({
  id:String(r.id),
  name:String(r.displayName||r.username||r.id),
  username:String(r.username||'').replace(/^@/,''),
  status:String(r.status||'connected'),
  isActive:r.isActive!==false,
  needsReconnection:r.needsReconnection===true
 }));
}

export async function zernioStatus(){
 const c=await S.get('zernio-config','tiktok'),rows=await S.list('zernio-delivery',10);
 return {
  configured:!!c?.vault,
  enabled:c?.enabled===true,
  accountId:c?.accountId||'',
  accountName:c?.accountName||'',
  username:c?.username||'',
  enabledAt:c?.enabledAt||null,
  allowComment:c?.allowComment!==false,
  aiGenerated:c?.aiGenerated===true&&c?.aiGeneratedExplicit===true,
  deliveries:rows.map((d:any)=>({id:d.id,storyId:d.storyId,kind:d.kind,status:d.state?.phase,reason:d.state?.reason||null,url:d.state?.url||null})),
  plan:'Miễn phí 0đ/tháng cho tối đa 2 tài khoản, không cần thẻ tín dụng, không giới hạn số bài đăng qua API Zernio v2.'
 };
}

export async function configureZernio(v:any){
 if(v.action==='pause'){
  const old=await S.get('zernio-config','tiktok');
  if(old)await S.put('zernio-config','tiktok',{...old,enabled:false},old.version);
  return zernioStatus();
 }
 if(v.action==='update-options'){
  const old=await S.get('zernio-config','tiktok');
  if(!old)fail('Lưu API key Zernio trước.');
  await S.put('zernio-config','tiktok',{...old,allowComment:v.allowComment!==false,aiGenerated:v.aiGenerated===true,aiGeneratedExplicit:true},old.version);
  return zernioStatus();
 }
 if(v.action==='save'){
  if(typeof v.apiKey!=='string'||v.apiKey.trim().length<16||v.apiKey.length>4096||/[\r\n]/.test(v.apiKey))fail('Nhập API key Zernio hợp lệ.');
  const old=await S.get('zernio-config','tiktok');
  if(old?.enabled)fail('Tạm tắt Zernio trước khi thay API key.');
  if((await S.list('zernio-delivery',100)).some((d:any)=>!terminal.includes(d.state?.phase)))fail('Còn lượt Zernio đang giữ; đối soát xong trước khi thay khóa.');
  const apiKey=v.apiKey.trim();
  const rows=await accounts({apiKey});
  const vault=await seal({apiKey},key(),'kbl-zernio:tiktok');
  await S.put('zernio-config','tiktok',{vault,enabled:false},old?.version);
  return {...await zernioStatus(),accounts:rows};
 }
 const c=await credentials();
 if(!c)fail('Lưu API key Zernio trước.');
 if(v.action==='accounts')return {accounts:await accounts(c)};
 if(v.action!=='enable'||v.confirm!==true||v.privacy!=='PUBLIC_TO_EVERYONE'||v.promotional!==true)fail('Xác nhận đăng công khai và quảng bá chính tiệm trước khi bật.');
 if((await S.get('publer-config','tiktok'))?.enabled)fail('Tạm tắt Publer trước khi bật Zernio để tránh đăng trùng TikTok.');
 const direct=await S.sql().prepare("SELECT id FROM records WHERE (kind='tiktok-delivery' AND json_extract(data,'$.status')<>'complete') OR (kind='publishing-outbox' AND json_extract(data,'$.platform')='tiktok' AND json_extract(data,'$.state.phase')<>'published') OR (kind='publer-delivery' AND json_extract(data,'$.state.phase') NOT IN ('complete','expired')) LIMIT 1").first();
 if(direct)fail('Luồng TikTok cũ còn lượt chưa rõ kết quả. Đối soát trước khi bật Zernio.');
 const row=(await accounts(c)).find((r:any)=>r.id===v.accountId);
 if(!row)fail('Chọn đúng tài khoản TikTok đã liên kết trong Zernio.');
 if(row.status!=='connected'||!row.isActive||row.needsReconnection)fail('Tài khoản TikTok trong Zernio cần kết nối lại trước khi bật.');
 const old=await S.get('zernio-config','tiktok');
 if(old?.accountId&&old.accountId!==row.id&&(await S.list('zernio-delivery',100)).some((d:any)=>!terminal.includes(d.state?.phase)))fail('Đích cũ còn lượt chờ; chưa đổi tài khoản.');
 await S.put('zernio-config','tiktok',{
  ...old,
  accountId:row.id,
  accountName:row.name,
  username:row.username,
  enabled:true,
  enabledAt:old?.enabled&&old.accountId===row.id?old.enabledAt:Date.now(),
  allowComment:v.allowComment!==false,
  aiGenerated:v.aiGenerated===true,
  aiGeneratedExplicit:true
 },old?.version);
 await S.event('zernio-enabled','Đã bật tự đăng TikTok miễn phí qua Zernio v2 cho video local mới; giữ nguyên các kênh và lượt cũ.');
 return zernioStatus();
}

async function validated(prepared:any,at:number,c:any,origin:string){
 if(!zernioCandidate(prepared,c.enabledAt,at))return null;
 const story=await S.get('story',prepared.storyId),assetId=prepared.assetIds[0];
 if(!story||!ALLOWED_KINDS.includes(story.kind))return null;
 const jobs=(await S.sql().prepare("SELECT stage,result FROM jobs WHERE story_id=? AND stage IN ('review','image-review','render') AND status='complete'").bind(story.id).all<any>()).results;
 const outputs=Object.fromEntries(jobs.map(j=>[j.stage,JSON.parse(j.result||'{}')]));
 if(outputs.review?.approved!==true||outputs['image-review']?.approved!==true||outputs.render?.videoId!==assetId)return null;
 const asset=await S.sql().prepare("SELECT id,bytes,mime FROM assets WHERE id=? AND story_id=? AND purpose='video-temp' AND deleted_at IS NULL").bind(assetId,story.id).first<any>();
 if(!asset||asset.mime!=='video/mp4'||asset.bytes>20000000)return null;
 if(story.kind==='product')for(const p of productsOf(story)){
  const current=await S.get('product',p.id),held=await S.get('product-photo-hold',productPhotoHoldKey(p.id,p.imageIds[0]));
  if(held||!current?.published||!current.available||current.posMissing||!current.imageIds?.includes(p.imageIds[0]))return null;
 }
 const prior=await S.sql().prepare("SELECT id FROM receipts WHERE story_id=? AND platform='tiktok' LIMIT 1").bind(story.id).first();
 if(prior)return null;
 const rawCaption=String(prepared.captions?.tiktok||'').trim();
 if(!rawCaption)return null;
 const caption=rawCaption.slice(0,2200);
 const base=new URL(origin);
 if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/')return null;
 const token=S.randomToken();
 await S.put('publishing-media',await S.sha(token),{assetId,storyId:story.id,expiresAt:at+259200000});
 const mediaUrl=base.origin+'/api/publishing-media/'+token;
 return {
  storyId:story.id,
  kind:story.kind,
  assetId,
  accountId:c.accountId,
  username:c.username||'',
  editionAt:Number(prepared.editionAt||prepared.orderedAt),
  caption,
  externalId:'kbl:'+story.id,
  idempotencyKey:'kbl-tiktok-'+story.id,
  mediaUrl,
  allowComment:c.allowComment!==false,
  aiGenerated:c.aiGenerated===true&&c.aiGeneratedExplicit===true,
  state:{phase:'ready',createdAt:at}
 };
}

export async function processZernio(origin:string){
 const cfg=await S.get('zernio-config','tiktok');
 if(!cfg?.enabled||!(await S.settings()).publicationEnabled)return;
 const at=Date.now();
 // Pre-check work read-only before touching publishing-lock to avoid 11,500+ idle D1 row writes/day.
 const preRecent=await S.list('zernio-delivery',100);
 const prePending=preRecent.filter((d:any)=>!terminal.includes(d.state?.phase));
 if(!prePending.length){
  const prepared=(await S.list('publication-prepared',6)).filter((p:any)=>p.variant==='video'&&zernioCandidate(p,cfg.enabledAt,at));
  let hasCandidate=false;
  for(const p of prepared){
   const id=await S.sha(p.storyId+':tiktok:zernio');
   if(!await S.get('zernio-delivery',id)){hasCandidate=true;break;}
  }
  if(!hasCandidate)return;
 }else if(prePending[0].state?.phase==='attention'&&prePending[0].state?.operation!=='publish'){
  return;
 }
 const lock='zernio:tiktok',stamp=String(at+90000);
 const got=await S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('publishing-lock',?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at WHERE CAST(records.data AS INTEGER)<? RETURNING id").bind(lock,stamp,at,at,at).first();
 if(!got)return;
 try{
  const c=await credentials();
  if(!c?.enabled||!c.accountId)return;
  const recent=await S.list('zernio-delivery',100);
  let pending=recent.filter((d:any)=>!terminal.includes(d.state?.phase));
  if(!pending.length)for(const p of await S.list('publication-prepared',6)){
   if(p.variant!=='video')continue;
   const id=await S.sha(p.storyId+':tiktok:zernio');
   if(await S.get('zernio-delivery',id))continue;
   const d=await validated(p,at,c,origin);
   if(!d)continue;
   await S.put('zernio-delivery',id,d);
   pending=[{...d,id}];
   break;
  }
  const d=pending[0];
  if(!d||d.accountId!==c.accountId)return;
  if(d.state?.phase==='attention'&&d.state?.operation!=='publish')return;
  const checkpoint=async(state:any)=>{
   if(state.phase!=='complete'){await S.put('zernio-delivery',d.id,{...d,state});return;}
   await S.sql().batch([
    S.sql().prepare("UPDATE records SET data=?,updated_at=?,version=version+1 WHERE kind='zernio-delivery' AND id=?").bind(JSON.stringify({...d,state}),Date.now(),d.id),
    S.sql().prepare('INSERT OR IGNORE INTO receipts(id,story_id,platform,variant,external_id,url,at) VALUES(?,?,?,?,?,?,?)').bind(d.storyId+':tiktok:video',d.storyId,'tiktok','video',state.externalId,state.url,state.verifiedAt)
   ]);
  };
  if(d.kind==='product'&&(!d.state?.phase||d.state?.phase==='ready')){
   const story=await S.get('story',d.storyId);
   if(!story)return;
   for(const p of productsOf(story)){
    const current=await S.get('product',p.id),held=await S.get('product-photo-hold',productPhotoHoldKey(p.id,p.imageIds[0]));
    if(held||!current?.published||!current.available||current.posMissing||!current.imageIds?.includes(p.imageIds[0])){
     await checkpoint({...d.state,phase:'attention',operation:'preflight',reason:'Sản phẩm hoặc ảnh không còn đủ điều kiện trước khi gửi Zernio. Giữ video, chưa đăng.'});
     return;
    }
   }
  }
  await advanceZernio(d.state,d,{
   now:Date.now,
   checkpoint,
   request:(path:string,o:any={})=>zernioRequest(path,{...o,headers:{...headers(c),...(o.body?{'Content-Type':'application/json'}:{}),...(o.headers||{})}})
  });
 }finally{
  await S.sql().prepare("DELETE FROM records WHERE kind='publishing-lock' AND id=? AND data=?").bind(lock,stamp).run();
 }
}
