'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
function wrap(s,width){const out=[];let row='';for(const word of clean(s).split(' ')){if(row&&(row+' '+word).length>width){out.push(row);row=word;}else row+=(row?' ':'')+word;}if(row)out.push(row);return out.join('\n');}
function run(exe,args,cwd){return new Promise((resolve,reject)=>{const p=cp.spawn(exe,args,{cwd,windowsHide:true,shell:false,stdio:['ignore','ignore','pipe']});let err='';const timer=setTimeout(()=>{p.kill();reject(Error('Dựng thẻ tin local quá hạn.'));},120000);p.stderr.on('data',b=>err=(err+b).slice(-1600));p.on('error',e=>{clearTimeout(timer);reject(e);});p.on('exit',code=>{clearTimeout(timer);code===0?resolve():reject(Error('Thẻ tin local: '+err));});});}
async function createNewsImages({job,lease,bridge,config,workDir}){
 job=structuredClone(job);const story=job.context.story,cards=job.context.newsCards;
 if(story?.kind!=='news'||story.newsPolicy!=='api-local-news-v1'||cards?.length!==2||job.context.outputs.review?.approved!==true)throw Error('Chỉ dựng thẻ tin từ bản API đã được kiểm tra.');
 if(!/^[a-zA-Z0-9_-]{1,100}$/.test(job.storyId||'')||cards.some(c=>typeof c.title!=='string'||c.title.length>150||typeof c.body!=='string'||c.body.length>700||!Array.isArray(c.sources)||c.sources.length>3||!Number.isFinite(c.at)))throw Error('Đầu vào thẻ tin vượt giới hạn.');
 const hash=crypto.createHash('sha256').update(JSON.stringify(cards)).digest('hex'),dir=path.join(workDir,job.storyId,hash);fs.mkdirSync(dir,{recursive:true});
 for(const [kind,name]of Object.entries({regular:'BeVietnamPro-Regular.ttf',bold:'BeVietnamPro-Bold.ttf'}))fs.copyFileSync(path.join(__dirname,'card-assets',name),path.join(dir,'news-'+kind+'.ttf'));
 const tools=require('./render.cjs').toolsFor(config),rows=[];
 for(let i=0;i<cards.length;i++){
  const c=cards[i],prefix='news-'+i,filters=[];
  const draw=(name,value,x,y,size,color='0x102c43',font='regular')=>{const file=prefix+'-'+name+'.txt';fs.writeFileSync(path.join(dir,file),value,'utf8');filters.push(`drawtext=fontfile=news-${font}.ttf:textfile=${file}:expansion=none:x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}:line_spacing=12`);};
  filters.push('drawbox=x=28:y=28:w=1024:h=1864:color=0xead1bf:t=2','drawbox=x=30:y=30:w=1020:h=200:color=0xfff2e9:t=fill','drawbox=x=64:y=530:w=6:h=820:color=0x9b4d2d:t=fill');
  draw('brand','KIM BẢO LÂM',64,72,49,'0x9b4d2d','bold');draw('kind',c.label,64,151,22,'0x9b4d2d','bold');
  draw('title',wrap(c.title,c.title.length>100?34:30),64,290,c.title.length>100?42:50,'0x102c43','bold');
  draw('body',wrap(c.body,c.body.length>430?43:38),98,560,c.body.length>430?36:42);
  draw('sources','Nguồn: '+[...new Set(c.sources)].join(' · '),64,1410,23,'0x65717d');
  draw('time','Chốt tin: '+new Date(c.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false}),64,1475,25,'0x65717d');
  draw('label','Đồ họa dữ liệu · không phải ảnh sự kiện',64,1540,24,'0x65717d');
  draw('domain','tiemvangkimbaolam.id.vn',64,1600,27,'0x9b4d2d','bold');
  // Leave 1650–1800 clear for the existing timed subtitle overlay.
  draw('note',wrap(c.disclaimer,57),64,1830,24,'0x9b4d2d');
  const output=prefix+'.jpg';await run(tools.ffmpeg,['-y','-nostdin','-threads','1','-filter_threads','1','-f','lavfi','-i','color=c=0xfffdfb:s=1080x1920','-vf',filters.join(','),'-frames:v','1','-q:v','2',output],dir);
  const bytes=fs.readFileSync(path.join(dir,output)),expected=crypto.createHash('sha256').update(bytes).digest('hex');
  const saved=await bridge.request('/api/worker/assets?storyId='+job.storyId+'&purpose=news-image','POST',bytes,{'Content-Type':'image/jpeg','x-kbl-job-id':job.id,'x-kbl-job-lease':lease});if(saved.assetId!==expected)throw Error('Thẻ tin chưa có xác nhận đúng hash.');
  rows.push({assetId:saved.assetId,caption:'Đồ họa local từ dữ kiện và nguồn đã kiểm tra; không phải ảnh chụp sự kiện.'});
 }
 fs.writeFileSync(path.join(dir,'news-card-receipt.json'),JSON.stringify({hash,cards,rows}));return {rows,newsCardHash:hash};
}
module.exports={createNewsImages,wrap};
