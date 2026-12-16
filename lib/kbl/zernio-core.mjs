// Zernio API v2 transport for automatic TikTok video publishing.
// Separate from legacy TikTok Direct Post and Publer lanes.
// Every mutation is checkpointed before sending and carries Idempotency-Key + externalId.
export const ZERNIO_API='https://api.zernio.com/v2';
export const zernioId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
const GOLD_FRESH_MS=2*3600000;
const OTHER_FRESH_MS=86400000;

export async function zernioRequest(path,options={},fetcher=fetch){
 if(!/^\/(?:accounts|posts)(?:[/?]|$)/.test(path))throw Object.assign(Error('Đường dẫn Zernio không hợp lệ.'),{status:400});
 // Cloudflare Workers supports manual/follow only (redirect:'error' throws TypeError).
 // Refuse 3xx responses explicitly so Bearer credentials are never forwarded.
 let r;
 try{
  r=await fetcher(ZERNIO_API+path,{...options,headers:{'User-Agent':'KBL-Worker/2.2',...(options.headers||{})},redirect:'manual',signal:AbortSignal.timeout(25000)});
 }catch{
  throw Object.assign(Error('Không nhận được phản hồi từ Zernio. Kiểm tra mạng rồi thử lại.'),{status:502,httpStatus:0});
 }
 if(r.status>=300&&r.status<400){
  await r.body?.cancel?.().catch(()=>{});
  throw Object.assign(Error('Zernio trả chuyển hướng ('+r.status+'); đã chặn để bảo vệ khóa kết nối.'),{status:502,httpStatus:r.status});
 }
 if(!r.ok){
  let detail='';
  try{
   const v=await r.json();
   const raw=v?.error?.message||v?.message||v?.error||'';
   if(typeof raw==='string'&&raw.trim())detail=': '+raw.replace(/Bearer\s+\S+/gi,'[token]').slice(0,160);
  }catch{await r.body?.cancel?.().catch(()=>{});}
  throw Object.assign(Error('Zernio chưa xác nhận yêu cầu ('+r.status+')'+detail),{status:r.status>=400&&r.status<500?409:502,httpStatus:r.status});
 }
 try{return await r.json();}catch{throw Object.assign(Error('Phản hồi Zernio không hợp lệ.'),{status:502});}
}

export function zernioTikTokUrl(raw,username=''){
 if(typeof raw!=='string'||!raw.trim())return null;
 let u;try{u=new URL(raw.trim());}catch{return null;}
 if(u.protocol!=='https:'||!['www.tiktok.com','tiktok.com'].includes(u.hostname)||u.username||u.password)return null;
 const m=u.pathname.match(/^\/@([^/]+)\/video\/(\d+)\/?$/);
 if(!m)return null;
 const expected=String(username||'').replace(/^@/,'').trim().toLowerCase();
 if(expected&&decodeURIComponent(m[1]).toLowerCase()!==expected)return null;
 return {externalId:m[2],url:'https://www.tiktok.com/@'+m[1]+'/video/'+m[2]};
}

export function zernioLegState(post,input){
 const legs=Array.isArray(post?.platforms)?post.platforms:[];
 const leg=legs.find(p=>p&&p.platform==='tiktok'&&(!input.accountId||p.accountId===input.accountId))||legs.find(p=>p&&p.platform==='tiktok')||null;
 if(!leg)return {leg:null,status:String(post?.status||'unknown'),failedReason:null,receipt:null};
 const status=String(leg.status||'unknown');
 const failedReason=leg.error?.message||(typeof leg.error==='string'?leg.error:null);
 const receipt=status==='published'?zernioTikTokUrl(leg.platformPostUrl,input.username):null;
 return {leg,status,failedReason,receipt};
}

export function zernioCandidate(prepared,enabledAt,at){
 const stamp=Number(prepared?.editionAt||prepared?.orderedAt);
 const limit=prepared?.kind==='gold'?GOLD_FRESH_MS:OTHER_FRESH_MS;
 return prepared?.variant==='video'&&prepared.assetIds?.length===1&&Number.isFinite(stamp)&&stamp>=enabledAt&&stamp<=at&&at-stamp<=limit;
}

export async function advanceZernio(state,input,io){
 const save=async p=>{Object.assign(state,p);await io.checkpoint({...state});};
 if(state.phase==='complete'||state.phase==='expired')return state;
 if(state.phase==='sending'){
  await save({phase:'attention',operation:'publish',reason:'Lượt Zernio trước bị ngắt sau khi gửi; đối soát bằng mã bài gốc, không gửi trùng.'});
 }
 if(state.phase==='verify'||(state.phase==='attention'&&state.operation==='publish')){
  let post=null;
  if(state.postId){
   post=await io.request('/posts/'+encodeURIComponent(state.postId));
  }else{
   const q=new URLSearchParams({externalId:input.externalId,platform:'tiktok'});
   const res=await io.request('/posts?'+q);
   const list=Array.isArray(res?.data)?res.data:Array.isArray(res?.posts)?res.posts:[];
   const matches=list.filter(p=>p&&p.externalId===input.externalId);
   if(matches.length>1){await save({phase:'attention',operation:'ambiguous',reason:'Có nhiều bài trùng mã trên Zernio; cần đối soát thủ công.'});return state;}
   post=matches[0]||null;
   if(!post){
    if(state.sendingAt&&io.now()-state.sendingAt>180000){
     await save({phase:'attention',operation:'unconfirmed',reason:'Không tìm thấy bài gốc trên Zernio sau khi ngắt kết nối; kiểm tra Zernio trước khi xử lý.'});
    }
    return state;
   }
  }
  const postId=zernioId(post?.id)?post.id:state.postId;
  const info=zernioLegState(post,input);
  if(info.receipt){
   await save({phase:'complete',postId,...info.receipt,verifiedAt:io.now(),reason:null});
   return state;
  }
  if(['failed','cancelled'].includes(info.status)||post?.status==='failed'){
   await save({phase:'attention',operation:'failed',postId,reason:'Zernio/TikTok báo lỗi: '+String(info.failedReason||'không rõ lý do').slice(0,200)});
   return state;
  }
  if(info.status==='published'){
   await save({phase:'verify',postId,reason:'TikTok đã nhận bài; đang chờ Zernio đồng bộ liên kết công khai.'});
   return state;
  }
  await save({phase:'verify',postId,reason:null});
  return state;
 }
 if(state.phase==='attention')return state;
 if(state.phase==='ready'||!state.phase){
  const limit=input.kind==='gold'?GOLD_FRESH_MS:OTHER_FRESH_MS;
  if(io.now()-input.editionAt>limit){
   await save({phase:'expired',reason:'Nội dung hết hạn trước khi gửi Zernio. Không đăng giá/tin cũ.'});
   return state;
  }
  let media;try{media=new URL(input.mediaUrl);}catch{throw Error('Thiếu đường dẫn HTTPS hợp lệ cho video.');}
  if(media.protocol!=='https:'||media.username||media.password)throw Error('Đường dẫn video Zernio phải là HTTPS an toàn.');
  const idempotencyKey=state.idempotencyKey||input.idempotencyKey||('kbl-tiktok-'+input.storyId);
  await save({phase:'sending',operation:'publish',sendingAt:io.now(),createdAt:state.createdAt||io.now(),idempotencyKey});
  const body={
   content:String(input.caption||'').slice(0,2200),
   externalId:input.externalId,
   mediaItems:[{type:'video',url:media.href,mimeType:'video/mp4',filename:'kbl-'+input.storyId+'.mp4'}],
   platforms:[{
    platform:'tiktok',
    accountId:input.accountId,
    platformOptions:{
     privacyLevel:'PUBLIC_TO_EVERYONE',
     allowComment:input.allowComment===true,
     allowDuet:false,
     allowStitch:false,
     commercialContentType:input.kind==='product'?'brand_organic':'none',
     videoMadeWithAi:input.aiGenerated===true,
     contentPreviewConfirmed:true,
     expressConsentGiven:true
    }
   }],
   publishNow:true
  };
  try{
   const post=await io.request('/posts',{method:'POST',headers:{'Idempotency-Key':idempotencyKey},body:JSON.stringify(body)});
   if(!zernioId(post?.id)){
    await save({phase:'attention',operation:'publish',reason:'Zernio chưa trả mã bài; giữ để đối soát read-only bằng mã gốc.'});
    return state;
   }
   const info=zernioLegState(post,input);
   if(info.receipt){await save({phase:'complete',postId:post.id,...info.receipt,verifiedAt:io.now(),reason:null});return state;}
   if(['failed','cancelled'].includes(info.status)||post.status==='failed'){
    await save({phase:'attention',operation:'failed',postId:post.id,reason:'Zernio/TikTok từ chối: '+String(info.failedReason||'không rõ lý do').slice(0,200)});
    return state;
   }
   await save({phase:'verify',postId:post.id,reason:info.status==='published'?'TikTok đã nhận bài; đang chờ Zernio đồng bộ liên kết công khai.':null});
  }catch(err){
   const status=err?.httpStatus;
   if(Number.isInteger(status)&&status>=400&&status<500&&status!==408&&status!==429){
    await save({phase:'attention',operation:'rejected',reason:String(err.message||'Zernio từ chối yêu cầu.').slice(0,240)});
   }else{
    await save({phase:'attention',operation:'publish',reason:'Chưa rõ Zernio đã nhận bài. Hệ thống tự đối soát bằng mã gốc, không gửi trùng.'});
   }
  }
 }
 return state;
}
