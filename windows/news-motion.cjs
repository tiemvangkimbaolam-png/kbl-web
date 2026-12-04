'use strict';
// Only the API-news lane uses this renderer. Illustrations never assert an event.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const VERSION='news-illustrated-motion-v2-ivory',ASSET_VERSION='news-illustrated-motion-v1',FPS=24,TRANSITION=0.55;
const {THEME}=require('./cards.cjs');
const CAPTION_STYLE='Style: News,Arial,48,&H00432C10,&H002D4D9B,&H00FBFDFF,&HFFFBFDFF,1,0,0,0,100,100,0,0,1,0,0,2,84,84,340,1';
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const fold=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
const token=s=>fold(s).replace(/[^a-z0-9]/g,'');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function wrap(s,width){const out=[];let row='';for(const w of clean(s).split(' ')){if(row&&(row+' '+w).length>width){out.push(row);row=w;}else row+=(row?' ':'')+w;}if(row)out.push(row);return out.join('\n');}
function short(s,max=150){s=clean(s);if(s.length<=max)return s;return s.slice(0,max).replace(/\s+\S*$/,'')+'…';}
function theme(text){const t=fold(text);if(/hormuz|tau |van tai|dau tho|shipping|tanker/.test(t))return'shipping';if(/usd|do la|lai suat|fed|lam phat|tieu dung|kinh te|ty gia/.test(t)&&!/gia vang/.test(t))return'economy';return'gold';}
function assets(){const dir=path.join(__dirname,'news-assets'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));if(manifest.version!==ASSET_VERSION||manifest.items?.length!==3)throw Error('Bộ ảnh tin chưa đủ manifest.');return manifest.items.map(row=>{if(!['gold','economy','shipping'].includes(row.topic)||row.file!==row.topic+'.png'||row.label!=='Ảnh minh họa AI · không phải ảnh sự kiện')throw Error('Nhãn ảnh tin không hợp lệ.');const file=path.join(dir,row.file);if(hash(fs.readFileSync(file))!==row.sha256)throw Error('Ảnh minh họa tin sai hash.');return{...row,path:file};});}
function signature(){return{version:VERSION,assets:assets().map(({topic,sha256})=>({topic,sha256}))};}
function locate(timings,text){const wanted=clean(text).split(' ').map(token).filter(Boolean).slice(0,5),words=timings.map(w=>token(w.text));for(let i=0;i<=words.length-wanted.length;i++)if(wanted.length>=3&&wanted.every((w,k)=>words[i+k]===w))return timings[i].start;return null;}
function plan({write,timings,duration}){
 if(!Number.isFinite(duration)||duration<10||duration>150||!Array.isArray(write?.claims)||write.claims.length<2||write.claims.length>3||write.claims.some(c=>typeof c.fact!=='string'||c.fact.length>330))throw Error('Cần dữ kiện tin đã kiểm tra và giọng đọc hợp lệ.');
 const first=Math.max(3,Math.min(duration*0.22,locate(timings,write.claims[0].fact)??6));
 const outro=Math.min(duration-3,Math.max(first+write.claims.length*2,locate(timings,'Các thông tin trên được ghi nhận')??duration-7));
 const starts=write.claims.map((c,i)=>i===0?first:Math.max(first+i*1.5,Math.min(outro-(write.claims.length-i)*1.5,locate(timings,c.fact)??first+(outro-first)*i/write.claims.length)));
 const sections=[{start:0,end:first,label:'ĐIỂM TIN THỊ TRƯỜNG',text:short(write.headline),topic:'gold'},...write.claims.map((c,i)=>({start:starts[i],end:starts[i+1]??outro,label:'DỮ KIỆN '+(i+1),text:short(c.fact),topic:theme(c.fact)})),{start:outro,end:duration,label:'THEO DÕI THỊ TRƯỜNG',text:'Xem nguồn gốc trong bài viết. Thông tin tham khảo, không phải khuyến nghị đầu tư.',topic:'gold'}];
 const shots=[];for(const section of sections){const count=Math.ceil((section.end-section.start)/7.5);for(let k=0;k<count;k++){const start=section.start+(section.end-section.start)*k/count,end=section.start+(section.end-section.start)*(k+1)/count;shots.push({...section,start,end,seconds:end-start+(shots.length?TRANSITION:0),direction:shots.length%2});}}
 return shots.map((shot,i)=>({...shot,topic:shot.label==='THEO DÕI THỊ TRƯỜNG'&&shot.direction?'economy':shot.topic,seconds:shot.end-shot.start+(i<shots.length-1?TRANSITION:0)}));
}
async function render({dir,ffmpeg,run,write,timings,duration,at}){
 const pictures=assets(),shots=plan({write,timings,duration});
 for(const name of ['Regular','Bold'])fs.copyFileSync(path.join(__dirname,'card-assets','BeVietnamPro-'+name+'.ttf'),path.join(dir,'motion-'+name+'.ttf'));
 const sources=[...new Set((write.sourceUrls||[]).map(u=>new URL(u).hostname.replace(/^www\./,'')))].join(' · ');
 const stamp=new Date(at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false});
 for(let i=0;i<shots.length;i++){
  const s=shots[i],image=pictures.find(p=>p.topic===s.topic);fs.copyFileSync(image.path,path.join(dir,'motion-photo-'+i+'.png'));
  const zoom=s.direction?'1.065-on*0.00024':'1.015+on*0.00024',frames=Math.ceil(s.seconds*FPS),filters=[`scale=1188:885:force_original_aspect_ratio=increase,crop=1188:885,zoompan=z='${zoom}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=${frames}:s=952x710:fps=${FPS}`,`trim=duration=${s.seconds.toFixed(5)},setpts=PTS-STARTPTS,pad=1080:1920:64:650:color=${THEME.paper},setsar=1,format=yuv420p`];
  filters.push(`drawbox=x=0:y=0:w=1080:h=210:color=${THEME.peach}:t=fill`,`drawbox=x=64:y=248:w=952:h=390:color=${THEME.peach}:t=fill`,`drawbox=x=64:y=248:w=5:h=390:color=${THEME.copper}:t=fill`,`drawbox=x=63:y=649:w=954:h=712:color=${THEME.line}:t=2`);
  const draw=(name,text,x,y,size,color=THEME.ink,bold=false,extra='')=>{const file=`motion-${i}-${name}.txt`;fs.writeFileSync(path.join(dir,file),text,'utf8');filters.push(`drawtext=fontfile=motion-${bold?'Bold':'Regular'}.ttf:textfile=${file}:expansion=none:x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}:line_spacing=12${extra}`);};
  draw('brand','KIM BẢO LÂM',74,88,45,THEME.copper,true);draw('tag','TIN THỊ TRƯỜNG · '+stamp,74,157,22,THEME.muted);
  draw('label',s.label,94,282,23,THEME.copper,true);draw('headline',wrap(s.text,31),94,338,46,THEME.ink,true,":alpha='min(1,t/0.35)'");
  draw('sources','Nguồn: '+sources,74,1640,22,THEME.muted);draw('domain','tiemvangkimbaolam.id.vn',74,1685,26,THEME.copper,true);draw('ai','Ảnh minh họa AI · không phải ảnh sự kiện',74,1760,22,THEME.muted);
  filters.push(`drawbox=x=74:y=1736:w=932:h=2:color=${THEME.line}:t=fill`);
  await run(ffmpeg,['-y','-nostdin','-threads','1','-filter_threads','1','-i','motion-photo-'+i+'.png','-vf',filters.join(','),'-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-t',String(s.seconds),`motion-shot-${i}.mp4`],dir);
 }
 const graph=[];for(let i=0;i<shots.length;i++)graph.push(`[${i}:v]settb=AVTB,setpts=PTS-STARTPTS[v${i}]`);
 let previous='v0';for(let i=1;i<shots.length;i++){const next='mix'+i;graph.push(`[${previous}][v${i}]xfade=transition=${i%2?'fade':'smoothleft'}:duration=${TRANSITION}:offset=${shots[i].start.toFixed(5)}[${next}]`);previous=next;}
 graph.push(`[${previous}]subtitles=captions.ass,fade=t=in:st=0:d=0.3,fade=t=out:st=${Math.max(0,duration-0.35)}:d=0.35[v]`);
 const maxRate=Math.max(450,Math.min(2200,Math.floor(155000/duration-128)));
 await run(ffmpeg,['-y','-nostdin','-filter_complex_threads','1',...shots.flatMap((_,i)=>['-i',`motion-shot-${i}.mp4`]),'-i','voice.mp3','-filter_complex',graph.join(';'),'-map','[v]','-map',`${shots.length}:a`,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','24','-maxrate',maxRate+'k','-bufsize',(maxRate*2)+'k','-c:a','aac','-b:a','128k','-af','apad','-t',String(duration),'-movflags','+faststart','video.building.mp4'],dir);
 fs.writeFileSync(path.join(dir,'news-motion-receipt.json'),JSON.stringify({version:VERSION,assets:signature().assets,shots,duration,illustrationLabel:'Ảnh minh họa AI · không phải ảnh sự kiện'}));
}
module.exports={VERSION,CAPTION_STYLE,signature,theme,plan,render};
