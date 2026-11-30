// Publer transport is deliberately separate from the direct TikTok adapter.
// Every mutation is durably checkpointed before sending; no timeout is retried.
export const PUBLER_API='https://app.publer.com/api/v1';
export const publerId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
export async function publerRequest(path,options={},fetcher=fetch){
 if(!/^\/(?:accounts|workspaces|media|posts|job_status)(?:[/?]|$)/.test(path))throw Error('Đường dẫn Publer không hợp lệ.');
 const r=await fetcher(PUBLER_API+path,{...options,redirect:'error',signal:AbortSignal.timeout(25000)});
 if(!r.ok){await r.body?.cancel();throw Object.assign(Error('Publer chưa xác nhận yêu cầu ('+r.status+').'),{httpStatus:r.status});}
 try{return await r.json();}catch{throw Error('Phản hồi Publer không hợp lệ.');}
}
export function publerReceipt(row,input){
 if(!row||row.network!=='tiktok'||row.account_id!==input.accountId||row.text!==input.caption||!['published','published_posted'].includes(row.state))return null;
 let u;try{u=new URL(row.post_link);}catch{return null;}
 const m=u.pathname.match(/^\/@([^/]+)\/video\/(\d+)\/?$/);
 if(u.protocol!=='https:'||u.hostname!=='www.tiktok.com'||u.username||u.password||u.search||u.hash||!m)return null;
 if(input.username&&decodeURIComponent(m[1]).toLowerCase()!==input.username.toLowerCase())return null;
 return{externalId:m[2],url:u.href};
}
export function publerCandidate(prepared,enabledAt,at){
 const stamp=Number(prepared?.editionAt||prepared?.orderedAt);
 return prepared?.variant==='video'&&prepared.assetIds?.length===1&&Number.isFinite(stamp)&&stamp>=enabledAt&&stamp<=at&&at-stamp<=(prepared.kind==='gold'?300000:86400000);
}
export async function advancePubler(state,input,io){
 const save=async p=>{Object.assign(state,p);await io.checkpoint({...state});};
 if(state.phase==='complete')return state;
 if(state.phase==='sending')await save({phase:'attention',reason:'Lượt Publer trước bị ngắt; giữ nguyên để đối soát, không gửi lại.'});
 // Reconcile only the exact, unique frozen caption on the selected account.
 if(state.phase==='job'||state.phase==='verify'||(state.phase==='attention'&&state.operation==='publish')){
  if(state.phase==='job'){
   const j=await io.request('/job_status/'+encodeURIComponent(state.jobId));
   if(j?.data?.status==='failed'||j?.data?.result?.status==='failed'){await save({phase:'attention',reason:'Publer báo lỗi xử lý. Giữ lượt và kiểm tra biên nhận; chưa gửi lại.'});return state;}
  }
  const q=new URLSearchParams({state:'published_posted',page:'0',query:input.marker,from:new Date(state.createdAt-60000).toISOString(),to:new Date(io.now()+60000).toISOString()});q.append('account_ids[]',input.accountId);
  const rows=await io.request('/posts?'+q),matches=(rows?.posts||[]).map(r=>publerReceipt(r,input)).filter(Boolean);
  if(matches.length===1)await save({phase:'complete',...matches[0],verifiedAt:io.now(),reason:null});
  else if(matches.length>1)await save({phase:'attention',reason:'Có nhiều bài trùng nội dung trên Publer; cần đối soát.'});
  return state;
 }
 if(state.phase==='attention')return state;
 if(state.phase==='ready'||!state.phase){
  const bytes=await io.readVideo();if(!bytes?.byteLength||bytes.byteLength>20000000)throw Error('Video local không hợp lệ hoặc vượt 20 MB.');
  const body=new FormData();body.set('file',new Blob([bytes],{type:'video/mp4'}),'kbl-'+input.storyId+'.mp4');body.set('direct_upload','true');body.set('in_library','false');
  await save({phase:'sending',operation:'upload',sendingAt:io.now(),createdAt:state.createdAt||io.now()});
  try{
   const media=await io.request('/media',{method:'POST',body});
   if(!publerId(media?.id)||media.type!=='video')throw Error('missing media');
   const path=new URL(media.path);if(path.protocol!=='https:'||path.username||path.password)throw Error('invalid media URL');
   await save({phase:'media',mediaId:media.id,mediaPath:media.path,thumbnail:media.thumbnail||null,reason:null});
  }catch{await save({phase:'attention',reason:'Upload Publer chưa được xác nhận. Giữ video, không tự tải lại.'});}
  return state;
 }
 if(state.phase==='media'){
  // Last-minute freshness check happens before the actual publishing mutation.
  if(io.now()-input.editionAt>(input.kind==='gold'?300000:86400000)){
   await save({phase:'expired',reason:'Nội dung hết hạn trước khi gửi đăng. Không đăng giá/tin cũ.'});return state;
  }
  const body={bulk:{state:'scheduled',posts:[{accounts:[{id:input.accountId}],networks:{tiktok:{type:'video',text:input.caption,media:[{id:state.mediaId,path:state.mediaPath,...(state.thumbnail?{thumbnails:[{real:state.thumbnail,small:state.thumbnail}],default_thumbnail:0}:{})}],details:{privacy:'PUBLIC_TO_EVERYONE',comment:input.allowComment===true,duet:false,stitch:false,promotional:true,paid:false,reminder:false,ai_generated:true}}}}]}};
  await save({phase:'sending',operation:'publish',sendingAt:io.now()});
  try{const r=await io.request('/posts/schedule/publish',{method:'POST',body:JSON.stringify(body)});if(!publerId(r?.job_id))throw Error('missing job');await save({phase:'job',jobId:r.job_id,reason:null});}
  catch{await save({phase:'attention',reason:'Chưa rõ Publer đã nhận bài. Chỉ đối soát bài gốc, không gửi lại.'});}
 }
 return state;
}
