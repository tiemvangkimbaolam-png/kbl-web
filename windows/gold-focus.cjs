'use strict';
const fs=require('node:fs'),path=require('node:path');
const VERSION='gold-focus-word-boundaries-v2-broll';
const CODES=['9999','980','610'],LABELS={'9999':'999.9','980':'980','610':'610'};
const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
const token=s=>String(s||'').toLowerCase().replace(/[,:;!?]+$/g,'').replace(/\.$/,'');
const digits=s=>String(s).replace(/\D/g,'');
function plan(story,timings,duration,script){
 if(story?.kind!=='gold'||!Array.isArray(story.priceSnapshot?.rows)||!Number.isFinite(duration)||duration<=0)throw Error('Thiếu bản chụp bảng giá đã chốt.');
 if(!Array.isArray(timings)||!timings.length||norm(timings.map(w=>w.text).join(' '))!==norm(script))throw Error('Thiếu mốc giọng thật khớp toàn bộ lời đọc giá.');
 let last=0;for(const w of timings){if(!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.start<last-.03||w.end<=w.start||w.end>duration+.1)throw Error('Mốc giọng bảng giá không hợp lệ.');last=w.end;}
 const rows=CODES.map(code=>{const matches=story.priceSnapshot.rows.filter(r=>r.code===code);if(matches.length!==1)throw Error('Bảng giá thiếu/trùng loại vàng '+code);const r=matches[0];if(![r.buy,r.sell].every(n=>Number.isFinite(n)&&n>0)||r.sell<r.buy||!['đồng/chỉ','đ/chỉ'].includes(r.unit))throw Error('Giá chốt không hợp lệ.');return r;});
 const anchors=rows.map(r=>timings.findIndex(w=>token(w.text)===LABELS[r.code]));
 if(anchors.some((n,i)=>n<1||i&&n<=anchors[i-1]))throw Error('Lời đọc không có đủ ba loại vàng theo bản chụp.');
 const ranges=[];
 for(let i=0;i<rows.length;i++){
  const row=rows[i],begin=anchors[i],limit=anchors[i+1]??timings.length;
  const buy=timings.findIndex((w,j)=>j>begin&&j<limit&&token(w.text)==='mua');
  const sell=timings.findIndex((w,j)=>j>buy&&j<limit&&token(w.text)==='bán');
  const buyValue=timings.findIndex((w,j)=>j>buy&&j<sell&&digits(w.text)===String(row.buy));
  const sellValue=timings.findIndex((w,j)=>j>sell&&j<limit&&digits(w.text)===String(row.sell));
  if(buy<0||sell<0||buyValue<0||sellValue<0)throw Error('Lời đọc mua/bán không khớp giá '+row.code+'; giữ việc để kiểm tra.');
  const next=anchors[i+1];
  const close=i===rows.length-1?timings.findIndex((w,j)=>j>sellValue&&token(w.text)==='giá'):-1;
  const start=timings[begin-1]?.text.toLowerCase()==='vàng'?timings[begin-1].start:timings[begin].start;
  const end=next!==undefined?(token(timings[next-1]?.text)==='vàng'?timings[next-1].start:timings[next].start):close>sellValue?timings[close].start:timings.at(-1).end;
  if(!(start<timings[sell].start&&timings[sell].start<end))throw Error('Khoảng cảnh bảng giá không hợp lệ.');
  ranges.push({row,start,sellStart:timings[sell].start,end,buyValueStart:timings[buyValue].start,sellValueStart:timings[sellValue].start});
 }
 const scenes=[{type:'open',start:0,end:ranges[0].start}];
 for(const r of ranges)scenes.push({type:'rate',code:r.row.code,side:'buy',start:r.start,end:r.sellStart,row:r.row},{type:'rate',code:r.row.code,side:'sell',start:r.sellStart,end:r.end,row:r.row});
 if(ranges.at(-1).end<duration)scenes.push({type:'close',start:ranges.at(-1).end,end:duration});
 const fps=24;return scenes.filter(s=>s.end>s.start).map((s,i)=>({...s,startFrame:Math.round(s.start*fps),endFrame:i===scenes.length-1?Math.round(duration*fps):Math.round(s.end*fps)}));
}
function frameHtml({scene,story,company,preview=false,transparent=false,cards=require('./cards.cjs')}){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>new Intl.NumberFormat('vi-VN').format(n)+' đ';
 const when=new Date(story.editionAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',hour12:false});
 const rate=scene.type==='rate',label=rate?LABELS[scene.code]:'';
 const title=rate?'VÀNG '+label:scene.type==='open'?'BẢNG GIÁ VÀNG KIM BẢO LÂM':'XÁC NHẬN GIÁ TẠI TIỆM';
 const side=(key,name)=>`<div class="focus-price ${scene.side===key?'reading':''}"><span>${name}</span><strong>${money(scene.row[key])}</strong><small>đồng / chỉ</small></div>`;
 const stage=`<section class="focus-panel"><div class="focus-time">CHỐT GIÁ: ${esc(when)}</div>${rate?`<div class="focus-purity">VÀNG ${label}</div><div class="focus-unit">1 chỉ = 3,75 gram</div><div class="focus-prices">${side('buy','MUA VÀO')}${side('sell','BÁN RA')}</div><div class="focus-now">ĐANG ĐỌC: ${scene.side==='buy'?'GIÁ MUA VÀO':'GIÁ BÁN RA'}</div>`:`<div class="focus-welcome">${scene.type==='open'?'Giá vàng hôm nay<br>tại Kim Bảo Lâm':'Cảm ơn anh chị<br>đã theo dõi'}</div><div class="focus-disclaimer">Giá tại thời điểm chốt bảng.<br>Xác nhận trực tiếp tại tiệm trước khi giao dịch.</div>`}</section>`;
 let html=cards.buildLuxuryCardHtml({company,rows:[],dateStr:'',index:0,preview:false,logoFile:cards.findLogo(),editorial:{index:rate?CODES.indexOf(scene.code):0,total:3,title,sub:preview?'BẢN XEM TRƯỚC · GIÁ LỊCH SỬ ĐÃ CHỐT':'Đơn vị: đồng / chỉ · Nguồn giá POS đã chốt',stage}});
 html=html.replace('BẢN TIN THỊ TRƯỜNG VÀNG TỰ ĐỘNG','BẢN TIN GIÁ VÀNG TẠI TIỆM').replace('TIÊU ĐIỂM THỊ TRƯỜNG VÀNG','BẢNG GIÁ THEO TỪNG LOẠI VÀNG').replace('TIN CÓ NGUỒN & THỜI ĐIỂM RÕ RÀNG · KHÔNG TƯ VẤN ĐẦU TƯ','GIÁ ĐÃ CHỐT · VUI LÒNG XÁC NHẬN TẠI QUẦY');
 // Rotate 3 warm boutique panel moods by day/edition so consecutive gold videos are visually fresh.
 const moodIdx=Math.abs(Math.floor(Number(story.editionAt||0)/(6*3600000)))%3;
 const panelBg=transparent
  ?'rgba(255,251,242,0.88)'
  :['linear-gradient(140deg,#fffdf8,#f8e8bf)','linear-gradient(140deg,#fffaf6,#f5dfd4)','linear-gradient(140deg,#fcfcf7,#efe4c6)'][moodIdx];
 const glassExtra=transparent?`.hdr,.ftr,.header,.footer,.brand-bar,.meta-bar,.editorial-head,.ed-head,.kbl-head,.kbl-foot{background:rgba(255,252,245,0.88)!important;backdrop-filter:blur(6px)}.focus-price{background:rgba(255,253,248,0.92)!important}.focus-price.reading{background:rgba(255,240,184,0.96)!important}`:'';
 return html.replace(/TIN CÓ NGUỒN &amp; THỜI ĐIỂM RÕ RÀNG · KHÔNG TƯ VẤN ĐẦU TƯ/g,'GIÁ ĐÃ CHỐT · VUI LÒNG XÁC NHẬN TẠI QUẦY').replace('</style>',`.focus-panel{height:760px;border:2px solid #d5a349;border-radius:28px;background:${panelBg};padding:30px 26px;text-align:center;box-shadow:0 12px 25px #6e182222}.focus-time{font-size:21px;font-weight:700;color:#8d5b16}.focus-purity{font-size:74px;font-weight:700;color:#6e1822;margin-top:34px}.focus-unit{font-size:23px;color:#675132;margin:5px 0 32px}.focus-prices{display:flex;gap:20px}.focus-price{width:50%;border:2px solid #dbc792;border-radius:22px;padding:26px 10px;background:#fffdf8}.focus-price span{display:block;font-size:30px;font-weight:700;color:#745334}.focus-price strong{display:block;font-size:49px;font-weight:700;margin:22px -4px 14px;color:#123c53;white-space:nowrap}.focus-price small{font-size:22px;color:#675132}.focus-price.reading{border:4px solid #c98e19;background:#fff0b8;box-shadow:0 0 0 7px #e9bd5f33}.focus-price.reading strong{color:#751722}.focus-now{margin-top:36px;font-size:24px;font-weight:700;color:#6e1822}.focus-welcome{font-size:53px;font-weight:700;color:#6e1822;line-height:1.4;margin:125px 0 50px}.focus-disclaimer{font-size:27px;line-height:1.6;color:#675132}${glassExtra}</style>`);
}
async function render({dir,ffmpeg,run,story,company,timings,duration,script,preview=false,audioFile='voice.mp3',brollFile=null,cards,layout=require('./luxury-layout.cjs')}){
 const scenes=plan(story,timings,duration,script),files=[];
 const hasBroll=!!(brollFile&&fs.existsSync(path.join(dir,brollFile)));
 for(let i=0;i<scenes.length;i++)files.push(await layout.htmlImage({dir,key:'gold-focus-'+i,html:frameHtml({scene:scenes[i],story,company,preview,transparent:hasBroll,cards}),ffmpeg,run,transparent:hasBroll}));
 const inputs=[],filters=[];
 const totalSec=duration.toFixed(3);
 if(hasBroll){
  inputs.push('-i',brollFile);
  scenes.forEach((s,i)=>{
   const count=s.endFrame-s.startFrame;if(count<1)throw Error('Cảnh đọc quá ngắn.');
   const inIdx=i+1;
   inputs.push('-loop','1','-framerate','24','-t',String(count/24+.1),'-i',files[i]);
   filters.push(`[${inIdx}:v]format=rgba,trim=end_frame=${count},setpts=PTS-STARTPTS,setsar=1[ov${i}]`);
  });
  filters.push(scenes.map((_,i)=>`[ov${i}]`).join('')+`concat=n=${scenes.length}:v=1:a=0[ovall]`);
  filters.push(`[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=24,setsar=1,format=yuv420p[bg]`);
  filters.push(`[bg][ovall]overlay=0:0:shortest=1[comp]`);
  filters.push(`color=c=0x7a1f28:s=60x6:r=24:d=${totalSec}[prog]`);
  filters.push(`[comp][prog]overlay=x='56+908*clip(t/${totalSec},0,1)':y=240:shortest=1,subtitles=filename=captions.ass:fontsdir=card-fonts[v]`);
  const audioIdx=scenes.length+1;
  fs.writeFileSync(path.join(dir,'gold-focus-timeline.json'),JSON.stringify({version:VERSION,fps:24,duration,broll:true,scenes},null,2));
  await run(ffmpeg,['-y','-nostdin','-filter_complex_threads','1',...inputs,'-i',audioFile,'-filter_complex',filters.join(';'),'-map','[v]','-map',audioIdx+':a','-t',totalSec,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','21','-maxrate','2000k','-bufsize','4000k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-af','apad','-movflags','+faststart','video.building.mp4'],dir);
  return {scenes};
 }
 scenes.forEach((s,i)=>{
  const count=s.endFrame-s.startFrame;if(count<1)throw Error('Cảnh đọc quá ngắn.');
  inputs.push('-loop','1','-framerate','24','-t',String(count/24+.1),'-i',files[i]);
  const pulse=s.type==='rate'?"1+0.045*sin(PI*min(on,24)/24)^2":'1';
  filters.push(`[${i}:v]split[base${i}][crop${i}];[crop${i}]crop=976:790:52:440,zoompan=z='${pulse}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=976x790:fps=24[pulse${i}];[base${i}][pulse${i}]overlay=52:440:shortest=1,trim=end_frame=${count},setpts=PTS-STARTPTS,setsar=1,format=yuv420p[v${i}]`);
 });
 filters.push(scenes.map((_,i)=>`[v${i}]`).join('')+`concat=n=${scenes.length}:v=1:a=0[vcat]`);
 filters.push(`color=c=0x7a1f28:s=60x6:r=24:d=${totalSec}[prog]`);
 filters.push(`[vcat][prog]overlay=x='56+908*clip(t/${totalSec},0,1)':y=240:shortest=1,subtitles=filename=captions.ass:fontsdir=card-fonts[v]`);
 fs.writeFileSync(path.join(dir,'gold-focus-timeline.json'),JSON.stringify({version:VERSION,fps:24,duration,broll:false,scenes},null,2));
 await run(ffmpeg,['-y','-nostdin','-filter_complex_threads','1',...inputs,'-i',audioFile,'-filter_complex',filters.join(';'),'-map','[v]','-map',scenes.length+':a','-t',totalSec,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','22','-maxrate','1800k','-bufsize','3600k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-af','apad','-movflags','+faststart','video.building.mp4'],dir);
 return {scenes};
}
module.exports={VERSION,plan,frameHtml,render};
