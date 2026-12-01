'use strict';
const fs=require('node:fs'),path=require('node:path');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function segmentWindow(shots,index,FPS){
 const group=shots.filter(s=>s.i===shots[index].i);
 return {start:Math.min(...group.map(s=>s.from))/FPS,end:Math.max(...group.map(s=>s.limit))/FPS,offset:(shots[index].from-Math.min(...group.map(s=>s.from)))/FPS};
}
function progress(seconds,window){return clamp((seconds+window.offset-.35)/Math.max(.5,window.end-window.start-1),0,1);}
async function renderShots({dir,ffmpeg,run,write,media,shots,cards,FPS,theme,raster,wrap}){
 const clips=[];
 for(let index=0;index<shots.length;index++){
  const shot=shots[index],row=media.segments[shot.i],window=segmentWindow(shots,index,FPS),seconds=shot.frames/FPS,off=window.offset.toFixed(6),local=`(t+${off})`,key='layer-'+index;
  const color=name=>'0x'+theme[name].slice(1),graph=[],inputs=['-loop','1','-framerate',String(FPS),'-i',cards[shot.i]];
  let serial=0,prev=key+'b',imageLabel=null;
  const needed=row.photo||row.price;
  graph.push(`[0:v]trim=end_frame=${shot.frames},setpts=PTS-STARTPTS,setsar=1,format=yuv420p${needed?`,split=2[${prev}][${key}src]`:`[${prev}]`}`);
  if(needed)imageLabel=key+'src';
  const apply=(filter,extra='')=>{const next=key+'b'+(++serial);graph.push(`[${prev}]${extra}${filter}[${next}]`);prev=next;};
  const cover=(x,y,w,h,c='paper')=>apply(`drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${color(c)}:t=fill`);
  const text=(name,value,x,y,size,c='ink',bold=false,delay=0)=>{
   const file=key+'-'+name+'.txt';fs.writeFileSync(path.join(dir,file),value,'utf8');
   const a=`clip((${local}-${delay})/0.28,0,1)`,ease=`pow(1-clip((${local}-${delay})/0.6,0,1),3)`;
   apply(`drawtext=fontfile=news-fonts/BeVietnamPro-${bold?'Bold':'Regular'}.ttf:textfile=${file}:expansion=none:x='${x}+100*${ease}':y=${y}:fontsize=${size}:fontcolor=${color(c)}:alpha='${a}':line_spacing=12`);
  };
  cover(64,135,952,192);
  text('headline',wrap(write.headline,34,3),72,154,50,'ink',true);
  if(row.photo){
   cover(82,470,916,710);
   const entryFade=window.offset<.35?`,fade=t=in:st=0:d=${(.35-window.offset).toFixed(6)}:alpha=1`:'';
   graph.push(`[${imageLabel}]crop=916:710:82:470,format=rgba${entryFade}[${key}photo]`);
   const ease=`pow(1-clip(${local}/0.72,0,1),3)`;
   apply(`overlay=x='82+1050*${ease}':y=470:eval=frame:shortest=1`,`[${key}photo]`);
   // A source label enters independently of the photograph. No shake/zoom on
   // the full frame: dates, attribution and captions retain fixed coordinates.
   cover(82,1204,916,46);
   text('photo-label','ẢNH MINH HỌA',82,1215,29,'copper',true,.5);
  }else if(row.price?.type==='chart'){
   const grid=key+'-grid.ppm';fs.writeFileSync(path.join(dir,grid),raster(row.price,false).body);
   inputs.push('-loop','1','-framerate',String(FPS),'-i',grid);
   // Replace just the plot; keep original labels, actual endpoints and units.
   // Reveal the original raster in time order, never synthesize a price path.
   const duration=Math.max(.5,window.end-window.start-1).toFixed(6),p=`clip((T+${off}-0.35)/${duration},0,1)`;
   graph.push(`[${imageLabel}]crop=710:474:252:634,format=yuv444p[${key}data]`);
   graph.push(`[1:v]trim=end_frame=${shot.frames},setpts=PTS-STARTPTS,crop=710:474:170:24,format=yuv444p[${key}grid]`);
   graph.push(`[${key}data][${key}grid]blend=all_expr='if(lte(X,W*${p}),A,B)'[${key}plot]`);
   apply('overlay=252:634:shortest=1',`[${key}plot]`);
   cover(82,1195,916,65);
   text('observations',row.price.points.length+' mốc quan sát · '+new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(row.price.points[0].value)+' đến '+new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(row.price.points.at(-1).value)+' '+row.price.unit,82,1204,29,'ink',true,Math.min(1.2,(window.end-window.start)*.2));
  }else if(row.price){
   // Two isolated observations stay two observations, without an invented line.
   const parts=row.price.points.length;cover(82,620,916,222*parts);
   graph.push(`[${imageLabel}]split=${parts}${row.price.points.map((_,i)=>`[${key}p${i}]`).join('')}`);
   row.price.points.forEach((p,i)=>{
    const label=key+'price'+i,delay=i*.6;
    graph.push(`[${key}p${i}]crop=916:166:82:${620+i*222},format=rgba[${label}]`);
    const ease=`pow(1-clip((${local}-${delay})/0.7,0,1),3)`;
    apply(`overlay=x='82+1050*${ease}':y=${620+i*222}:eval=frame:shortest=1`,`[${label}]`);
   });
  }else{
   cover(115,636,855,475,'peach');
   wrap(row.text,40,8).split('\n').forEach((line,i)=>text('detail-'+i,line,115,648+i*46,34,'ink',false,.2+i*.14));
  }
  // Reading progress is a presentation cue, not a market-price indicator.
  const span=Math.max(.5,window.end-window.start).toFixed(6);
  graph.push(`color=c=${color('copper')}:s=28x6:r=${FPS}:d=${seconds.toFixed(6)}[${key}cursor]`);
  apply(`overlay=x='64+924*clip(${local}/${span},0,1)':y=377:eval=frame:shortest=1`,`[${key}cursor]`);
  apply('format=yuv420p');
  const script=key+'.ffgraph',file=key+'.mp4';fs.writeFileSync(path.join(dir,script),graph.join(';'));
  await run(ffmpeg,['-y','-nostdin','-filter_complex_threads','1',...inputs,'-filter_complex',graph.join(';'),'-map',`[${prev}]`,'-an','-frames:v',String(shot.frames),'-r',String(FPS),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-color_range','tv',file],dir);
  clips.push(file);
 }
 return clips;
}
module.exports={segmentWindow,progress,renderShots};
