'use strict';
// Only this worker's derived render tree; never POS, photos, profiles or source.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ID=/^[a-zA-Z0-9_-]{1,100}$/,HASH=/^[a-f0-9]{64}$/;
const KEY='local-cleanup-v1',MAX_FILES=20000;
function tree(root,target){
 const absolute=path.resolve(target),base=fs.realpathSync(root),rel=path.relative(base,absolute);
 if(!rel||rel.startsWith('..')||path.isAbsolute(rel)||path.dirname(absolute)!==base)throw Error('Thư mục dọn nằm ngoài vùng render.');
 const files=[],dirs=[];let bytes=0;
 function walk(p){const s=fs.lstatSync(p);if(s.isSymbolicLink())throw Error('Giữ thư mục có liên kết/reparse point.');
  if(s.isDirectory()){if(fs.realpathSync(p)!==path.resolve(p))throw Error('Đường dẫn dọn đã đổi.');dirs.push(p);for(const n of fs.readdirSync(p))walk(path.join(p,n));}
  else if(s.isFile()){files.push({path:p,bytes:s.size});bytes+=s.size;if(files.length>MAX_FILES)throw Error('Thư mục quá lớn để dọn trong một lượt.');}
  else throw Error('Giữ loại tệp không xác định.');
 }walk(absolute);return {files,dirs,bytes};
}
function create({workDir,ledger,bridge,now=Date.now,isBusy=()=>false}){
 const root=path.resolve(workDir);let busy=false,nextAt=0,cursor=0;
 const state=()=>ledger.get(KEY)||{audit:[],deletedBytes:0,deletedFiles:0};
 function track(id){if(!ID.test(id||'')||['voice-cache','news-openverse'].includes(id))throw Error('Mã hồ sơ dọn không hợp lệ.');const s=state();s.watch=[id,...(s.watch||[]).filter(v=>v!==id)].slice(0,100);ledger.set(KEY,s);}
 function protectedStory(id){
  const belongs=v=>{const j=v?.job||v;return (j?.storyId||j?.story_id)===id||j?.id===`KBL-${id}-render`||j?.id===`KBL-${id}-image`;};
  if(belongs(ledger.get('render-active')))return true;
  if(Object.values(ledger.get('claims')||{}).some(belongs))return true;
  if((ledger.get('outbox')||[]).some(v=>!['confirmed','discarded'].includes(v.status)&&String(v.jobId||'').startsWith('KBL-'+id+'-')))return true;
  if(ledger.db)for(const row of ledger.db.prepare("SELECT value FROM kv WHERE key LIKE 'news-held:%'").all())if(belongs(JSON.parse(row.value)))return true;
  return false;
 }
 function candidates(){if(!fs.existsSync(root))return [];if(fs.lstatSync(root).isSymbolicLink())throw Error('Giữ vùng render có liên kết.');const saved=state();
  return fs.readdirSync(root).filter(id=>ID.test(id)&&!['voice-cache','news-openverse'].includes(id)).filter(id=>{
   const p=path.join(root,id),s=fs.lstatSync(p);if(!s.isDirectory()||s.isSymbolicLink()||protectedStory(id))return false;
   return saved.audit.some(a=>a.storyId===id&&a.state==='deleting')||fs.readdirSync(p).some(n=>HASH.test(n)&&fs.existsSync(path.join(p,n,'render-receipt.json')));
  }).sort();
 }
 async function tick({force=false,dryRun=false}={}){
  if(busy||isBusy()||(!force&&now()<nextAt))return {skipped:true};busy=true;nextAt=now()+60000;
  try{const all=candidates();if(!all.length){nextAt=now()+300000;return {checked:0,deleted:0};}
   cursor%=all.length;const recent=(state().watch||[]).filter(id=>all.includes(id)).slice(0,3),rotated=[...all.slice(cursor),...all.slice(0,cursor)].filter(id=>!recent.includes(id)),ids=[...recent,...rotated.slice(0,10-recent.length)];cursor=(cursor+Math.max(1,10-recent.length))%all.length;
   const response=await bridge.request('/api/worker/local-retention?storyIds='+encodeURIComponent(JSON.stringify(ids)));
   if(response?.protocol!=='kbl-local-cleanup-v1'||!Array.isArray(response.stories))throw Error('Chưa có xác nhận dọn local từ website.');
   const result={checked:ids.length,deleted:0,bytes:0,held:[],eligible:[]};
   for(const id of ids){const proof=response.stories.find(s=>s.storyId===id);if(proof?.eligible!==true||!HASH.test(proof.render?.videoId||'')||proof.render?.jobId!==`KBL-${id}-render`){result.held.push({storyId:id,reason:proof?.reason||'unconfirmed'});continue;}
    if(isBusy()||protectedStory(id)){result.held.push({storyId:id,reason:'local-held'});continue;}
    const target=path.join(root,id),saved=state();
    const pending=saved.audit.find(a=>a.storyId===id&&a.state==='deleting'&&a.videoId===proof.render.videoId);
    let matched=!!pending;
    for(const n of fs.readdirSync(target).filter(n=>HASH.test(n))){const p=path.join(target,n),receipt=path.join(p,'render-receipt.json'),video=path.join(p,'video.mp4');
     if(!fs.existsSync(receipt)||!fs.existsSync(video))continue;
     // The walk verifies all ancestors before reading or deleting through them.
     tree(root,target);const r=JSON.parse(fs.readFileSync(receipt,'utf8'));
     if(r.inputHash===n&&r.videoHash===proof.render.videoId&&crypto.createHash('sha256').update(fs.readFileSync(video)).digest('hex')===proof.render.videoId)matched=true;
    }
    if(!matched){result.held.push({storyId:id,reason:'local-hash-unconfirmed'});continue;}
    const listing=tree(root,target);result.eligible.push({storyId:id,bytes:listing.bytes,files:listing.files.length});if(dryRun)continue;
    const audit={storyId:id,state:'deleting',videoId:proof.render.videoId,receiptCount:proof.receiptCount,checkedAt:proof.checkedAt,bytes:(pending?.bytes||0)+listing.bytes,files:(pending?.files||0)+listing.files.length,at:now()};
    saved.audit=saved.audit.filter(a=>a.storyId!==id);saved.audit.push(audit);saved.audit=[...saved.audit.filter(a=>a.state==='deleting'),...saved.audit.filter(a=>a.state!=='deleting').slice(-200)];ledger.set(KEY,saved);
    // Individual checked paths, no recursive rm and no shell-computed deletion.
    for(const f of listing.files){const s=fs.lstatSync(f.path);if(!s.isFile()||s.isSymbolicLink())throw Error('Tệp dọn đã đổi; giữ lại để kiểm tra.');fs.unlinkSync(f.path);}
    for(const d of listing.dirs.reverse()){if(fs.lstatSync(d).isSymbolicLink())throw Error('Thư mục dọn đã đổi.');fs.rmdirSync(d);}
    audit.state='deleted';audit.finishedAt=now();saved.watch=(saved.watch||[]).filter(v=>v!==id);saved.deletedBytes+=listing.bytes;saved.deletedFiles+=listing.files.length;ledger.set(KEY,saved);result.deleted++;result.bytes+=listing.bytes;
   }
   const saved=state();saved.lastCheckAt=now();saved.lastSummary={checked:result.checked,deleted:result.deleted,bytes:result.bytes};ledger.set(KEY,saved);return result;
  }finally{busy=false;}
 }
 return {tick,candidates,track,get busy(){return busy;}};
}
module.exports={create,tree};
