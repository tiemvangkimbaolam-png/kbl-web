import {env} from 'cloudflare:workers';
import * as S from './store';
import {seal,unseal} from './social-core.mjs';
import {publerRequest,publerId,publerCandidate,advancePubler} from './publer-core.mjs';
import {productsOf} from './social-caption.mjs';
import {productPhotoHoldKey} from './product-batch.mjs';
const key=()=>{const e=env as any;return e.KBL_SOCIAL_ENCRYPTION_KEY||e.KBL_PRICE_ENCRYPTION_KEY;};
const fail=(m:string)=>{throw Object.assign(Error(m),{status:409});};
const terminal=['complete','expired'];
async function credentials(){const c=await S.get('publer-config','tiktok');if(!c?.vault)return null;return{...c,...await unseal(c.vault,key(),'kbl-publer:tiktok')};}
const headers=(c:any)=>({Authorization:'Bearer-API '+c.apiKey,'Publer-Workspace-Id':c.workspaceId,Accept:'application/json'});
async function accounts(c:any){const rows=await publerRequest('/accounts',{headers:headers(c)});if(!Array.isArray(rows))fail('Publer chưa trả danh sách tài khoản.');return rows.filter((r:any)=>r.provider==='tiktok'&&publerId(r.id));}
export async function publerStatus(){
 const c=await S.get('publer-config','tiktok'),rows=await S.list('publer-delivery',10);
 return{configured:!!c?.vault,enabled:c?.enabled===true,workspaceId:c?.workspaceId||'',accountId:c?.accountId||'',accountName:c?.accountName||'',enabledAt:c?.enabledAt||null,allowComment:c?.allowComment===true,deliveries:rows.map(d=>({id:d.id,storyId:d.storyId,kind:d.kind,status:d.state?.phase,reason:d.state?.reason||null,url:d.state?.url||null})),plan:'API Publer cần gói Business. Chưa có kết nối hoặc chưa bật thì không gửi video.'};
}
export async function configurePubler(v:any){
 if(v.action==='pause'){const old=await S.get('publer-config','tiktok');if(old)await S.put('publer-config','tiktok',{...old,enabled:false},old.version);return publerStatus();}
 if(v.action==='save'){
  if(!publerId(v.workspaceId)||typeof v.apiKey!=='string'||v.apiKey.length<16||v.apiKey.length>4096||/[\r\n]/.test(v.apiKey))fail('Nhập Workspace ID và API key Publer hợp lệ.');
  const old=await S.get('publer-config','tiktok');
  if(old?.enabled)fail('Tạm tắt Publer trước khi thay kết nối.');
  if((await S.list('publer-delivery',100)).some(d=>!terminal.includes(d.state?.phase)))fail('Còn lượt Publer đang giữ; đối soát xong trước khi thay khóa.');
  const rows=await accounts(v),vault=await seal({apiKey:v.apiKey},key(),'kbl-publer:tiktok');
  await S.put('publer-config','tiktok',{vault,workspaceId:v.workspaceId,enabled:false},old?.version);
  return{...await publerStatus(),accounts:rows.map((r:any)=>({id:r.id,name:r.name}))};
 }
 const c=await credentials();if(!c)fail('Lưu khóa Publer trước.');
 if(v.action==='accounts')return{accounts:(await accounts(c)).map((r:any)=>({id:r.id,name:r.name}))};
 if(v.action!=='enable'||v.confirm!==true||v.privacy!=='PUBLIC_TO_EVERYONE'||v.promotional!==true||v.aiGenerated!==true)fail('Xác nhận đăng công khai, quảng bá chính tiệm và nhãn AI trước khi bật.');
 if((await S.get('zernio-config','tiktok'))?.enabled)fail('Tạm tắt Zernio trước khi bật Publer để tránh đăng trùng TikTok.');
 const direct=await S.sql().prepare("SELECT id FROM records WHERE (kind='tiktok-delivery' AND json_extract(data,'$.status')<>'complete') OR (kind='publishing-outbox' AND json_extract(data,'$.platform')='tiktok' AND json_extract(data,'$.state.phase')<>'published') LIMIT 1").first();
 if(direct)fail('Luồng TikTok cũ còn lượt chưa rõ kết quả. Giữ nguyên và đối soát trước khi bật Publer.');
 const row=(await accounts(c)).find((r:any)=>r.id===v.accountId);if(!row)fail('Chọn đúng tài khoản TikTok đã liên kết trong Publer.');
 // Explicit Publer account preset is owner-controlled; never silently substitute privacy.
 if(row.privacy_settings?.privacy!=='PUBLIC_TO_EVERYONE')fail('Trong Publer, đặt mặc định TikTok là công khai rồi kiểm tra lại.');
 const old=await S.get('publer-config','tiktok');
 if(old?.accountId&&old.accountId!==row.id&&(await S.list('publer-delivery',100)).some(d=>!terminal.includes(d.state?.phase)))fail('Đích cũ còn lượt chờ; chưa đổi tài khoản.');
 await S.put('publer-config','tiktok',{...old,accountId:row.id,accountName:row.name,enabled:true,enabledAt:old?.enabled&&old.accountId===row.id?old.enabledAt:Date.now(),allowComment:v.allowComment===true},old?.version);
 await S.event('publer-enabled','Đã bật TikTok qua Publer cho video local mới; giữ nguyên các kênh và lượt cũ.');return publerStatus();
}
async function validated(prepared:any,at:number,c:any){
 if(!publerCandidate(prepared,c.enabledAt,at))return null;
 const story=await S.get('story',prepared.storyId),assetId=prepared.assetIds[0];if(!story||!['gold','product','news','outlook'].includes(story.kind))return null;
 const jobs=(await S.sql().prepare("SELECT stage,result FROM jobs WHERE story_id=? AND stage IN ('review','image-review','render') AND status='complete'").bind(story.id).all<any>()).results;
 const outputs=Object.fromEntries(jobs.map(j=>[j.stage,JSON.parse(j.result||'{}')]));
 if(outputs.review?.approved!==true||outputs['image-review']?.approved!==true||outputs.render?.videoId!==assetId)return null;
 const asset=await S.sql().prepare("SELECT id,bytes,mime FROM assets WHERE id=? AND story_id=? AND purpose='video-temp' AND deleted_at IS NULL").bind(assetId,story.id).first<any>();if(!asset||asset.mime!=='video/mp4'||asset.bytes>20000000)return null;
 if(story.kind==='product')for(const p of productsOf(story)){const current=await S.get('product',p.id),held=await S.get('product-photo-hold',productPhotoHoldKey(p.id,p.imageIds[0]));if(held||!current?.published||!current.available||current.posMissing||!current.imageIds?.includes(p.imageIds[0]))return null;}
 const prior=await S.sql().prepare("SELECT id FROM receipts WHERE story_id=? AND platform='tiktok' LIMIT 1").bind(story.id).first();if(prior)return null;
 const marker='#KBL'+story.id,caption=String(prepared.captions?.tiktok||'').slice(0,2150)+'\n'+marker;if(!prepared.captions?.tiktok)return null;
 return{storyId:story.id,kind:story.kind,assetId,accountId:c.accountId,workspaceId:c.workspaceId,editionAt:Number(prepared.editionAt||prepared.orderedAt),caption,marker,allowComment:c.allowComment===true,state:{phase:'ready',createdAt:at}};
}
export async function processPubler(){
 const cfg=await S.get('publer-config','tiktok');if(!cfg?.enabled||!(await S.settings()).publicationEnabled)return;
 const at=Date.now();
 const preRecent=await S.list('publer-delivery',100);
 const prePending=preRecent.filter(d=>!terminal.includes(d.state?.phase));
 if(!prePending.length){
  const prepared=(await S.list('publication-prepared',6)).filter(p=>p.variant==='video'&&publerCandidate(p,cfg.enabledAt,at));
  let hasCandidate=false;
  for(const p of prepared){const id=await S.sha(p.storyId+':tiktok:publer');if(!await S.get('publer-delivery',id)){hasCandidate=true;break;}}
  if(!hasCandidate)return;
 }else if(prePending[0].state?.phase==='attention'&&prePending[0].state?.operation!=='publish'){return;}
 const lock='publer:tiktok',stamp=String(at+90000);
 const got=await S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('publishing-lock',?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at WHERE CAST(records.data AS INTEGER)<? RETURNING id").bind(lock,stamp,at,at,at).first();if(!got)return;
 try{
  const c=await credentials();if(!c?.enabled||!c.accountId)return;
  const recent=await S.list('publer-delivery',100);
  let pending=recent.filter(d=>!terminal.includes(d.state?.phase));
  if(!pending.length)for(const p of await S.list('publication-prepared',6)){
   if(p.variant!=='video')continue;const id=await S.sha(p.storyId+':tiktok:publer');if(await S.get('publer-delivery',id))continue;
   const d=await validated(p,at,c);if(!d)continue;
   await S.put('publer-delivery',id,d);pending=[{...d,id}];break;
  }
  const d=pending[0];if(!d||d.workspaceId!==c.workspaceId||d.accountId!==c.accountId)return;
  if(d.state?.phase==='attention'&&d.state?.operation!=='publish')return;
  const checkpoint=async(state:any)=>{
   if(state.phase!=='complete'){await S.put('publer-delivery',d.id,{...d,state});return;}
   // Provider proof and local receipt commit in the same transaction. A crash
   // or failed write retains the prior job for read-only reconciliation.
   await S.sql().batch([
    S.sql().prepare("UPDATE records SET data=?,updated_at=?,version=version+1 WHERE kind='publer-delivery' AND id=?").bind(JSON.stringify({...d,state}),Date.now(),d.id),
    S.sql().prepare('INSERT OR IGNORE INTO receipts(id,story_id,platform,variant,external_id,url,at) VALUES(?,?,?,?,?,?,?)').bind(d.storyId+':tiktok:video',d.storyId,'tiktok','video',state.externalId,state.url,state.verifiedAt)
   ]);
  };
  if(d.kind==='product'&&d.state?.phase==='media'){
   const story=await S.get('story',d.storyId);
   if(!story)return;
   for(const p of productsOf(story)){
    const current=await S.get('product',p.id),held=await S.get('product-photo-hold',productPhotoHoldKey(p.id,p.imageIds[0]));
    if(held||!current?.published||!current.available||current.posMissing||!current.imageIds?.includes(p.imageIds[0])){await checkpoint({...d.state,phase:'attention',operation:'preflight',reason:'Sản phẩm hoặc ảnh không còn đủ điều kiện trước khi gửi đăng. Giữ video, chưa gửi Publer.'});return;}
   }
  }
  await advancePubler(d.state,d,{now:Date.now,checkpoint,request:(path:string,o:any={})=>publerRequest(path,{...o,headers:{...headers(c),...(o.body instanceof FormData?{}:{'Content-Type':'application/json'})}}),readVideo:async()=>{if(!env.BUCKET)throw Error('Kho video chưa sẵn sàng.');const a=await env.BUCKET.get(d.assetId);if(!a)throw Error('Video local không còn.');return new Uint8Array(await a.arrayBuffer());}});
 }finally{await S.sql().prepare("DELETE FROM records WHERE kind='publishing-lock' AND id=? AND data=?").bind(lock,stamp).run();}
}
