'use strict';
const fs=require('node:fs'),path=require('node:path');
const VERSION='kbl-luxury-20261210-v1';
const CAPTION_STYLE='Style: News,Be Vietnam Pro,46,&H008AE2FF,&H00FFFFFF,&H00160E4A,&H00160E4A,1,0,0,0,100,100,0,0,1,1.5,0,5,104,104,0,1';
function decorate(html){return html.replace('</style>',`.caption-frame{position:absolute;left:52px;top:1300px;width:976px;height:190px;border-radius:24px;background:linear-gradient(135deg,#57151f,#702029);border:2px solid #d5a349;box-shadow:0 18px 30px #5e131c22}.reading-track{position:absolute;left:56px;top:240px;width:968px;height:6px;background:#dfc59299;border-radius:9px}</style>`).replace('</body>','<div class="reading-track"></div><div class="caption-frame"></div></body>');}
async function htmlImage({dir,key,html,ffmpeg,run}){
 const chrome=require('./cards.cjs').findChrome();if(!chrome)throw Error('Mẫu mới cần Chrome/Edge đã cài; giữ nguyên lượt để kiểm tra.');
 const htmlFile=path.join(dir,key+'.html'),png=path.join(dir,key+'.png');fs.writeFileSync(htmlFile,decorate(html),'utf8');
 await run(chrome,['--headless=new','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=1','--window-size=1080,1920','--screenshot='+png,'file:///'+htmlFile.replace(/\\/g,'/')],dir);
 await run(ffmpeg,['-y','-nostdin','-i',png,'-frames:v','1','-q:v','2',key+'.jpg'],dir);return key+'.jpg';
}
function captionAss(timings,total){
 if(!Array.isArray(timings)||!timings.length||!Number.isFinite(total)||total<=0)throw Error('Thiếu mốc giọng thật cho phụ đề.');
 const fmt=s=>{const n=Math.round(s*100);return Math.floor(n/360000)+':'+String(Math.floor(n/6000)%60).padStart(2,'0')+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');};
 const groups=[];let p=[],chars=0,last=0;for(const w of timings){if(typeof w.text!=='string'||!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.start<last-.03||w.end<=w.start||w.end>total+.1)throw Error('Mốc phụ đề không hợp lệ.');if(p.length&&(chars+w.text.length>56||p.length>=10||/[.!?;]$/.test(p.at(-1).text))){groups.push(p);p=[];chars=0;}p.push(w);chars+=w.text.length+1;last=w.end;}if(p.length)groups.push(p);
 const header='[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'+CAPTION_STYLE+'\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
 return header+groups.map((p,i)=>{const end=Math.min(total,groups[i+1]?.[0].start??p.at(-1).end+.4),split=p.length>=5?Math.ceil(p.length/2):-1;const text=p.map((w,j)=>(j===split?'\\N':j?' ':'')+'{\\kf'+Math.max(1,Math.round(((p[j+1]?.start??w.end)-w.start)*100))+'}'+w.text.replace(/[\\{}\r\n]/g,'')).join('');return 'Dialogue: 0,'+fmt(p[0].start)+','+fmt(end)+',News,,0,0,0,,{\\an5\\pos(540,1395)\\fad(60,60)}'+text;}).join('\n')+'\n';
}
async function renderCards({dir,ffmpeg,run,sceneFiles,duration}){
 const n=sceneFiles.length,seg=duration/n,fade=Math.min(.45,seg/5),args=[],filters=[];
 for(let i=0;i<n;i++){args.push('-loop','1','-framerate','24','-t',String(seg+(i<n-1?fade:0)),'-i',sceneFiles[i]);filters.push(`[${i}:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:0xfffdf7,setsar=1,fps=24,settb=AVTB,format=yuv420p[v${i}]`);}
 let prev='v0';for(let i=1;i<n;i++){filters.push(`[${prev}][v${i}]xfade=transition=fade:duration=${fade}:offset=${i*seg}[x${i}]`);prev='x'+i;}
 filters.push(`[${prev}]subtitles=filename=captions.ass:fontsdir=card-fonts[v]`);
 await run(ffmpeg,['-y','-nostdin','-filter_complex_threads','1',...args,'-i','voice.mp3','-filter_complex',filters.join(';'),'-map','[v]','-map',n+':a','-t',String(duration),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','22','-maxrate','1500k','-bufsize','3000k','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-af','apad','-movflags','+faststart','video.building.mp4'],dir);
}
async function newsFrame({dir,ffmpeg,run,write,at,index,total,preview}){
 const stamp=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',second:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',hourCycle:'h23'}).format(new Date(Number(at)||Date.now()));
 const cards=require('./cards.cjs'),html=cards.buildLuxuryCardHtml({company:{},rows:[],dateStr:stamp,index:0,preview:false,logoFile:cards.findLogo(),editorial:{index,total,title:write.headline,sub:preview?'BẢN XEM TRƯỚC · '+stamp:'Bản tin chốt lúc '+stamp+' · Tổng hợp từ nguồn xác thực',stage:'<div style="height:846px;border:2px solid #d5a349;border-radius:25px;background:#fffdf9"></div>'}});
 return htmlImage({dir,key:'news-frame-'+index,html,ffmpeg,run});
}
async function wrapNews({dir,ffmpeg,run,source,frame,key,frames}){
 const filter='[0:v]crop=952:1100:64:430,scale=928:800,setsar=1[content];[1:v][content]overlay=76:448:shortest=1,format=yuv420p[v]';
 const args=['-y','-nostdin','-filter_complex_threads','1',...(frames?['-i',source]:['-loop','1','-i',source]),'-loop','1','-framerate','24','-i',frame,'-filter_complex',filter,'-map','[v]','-an','-frames:v',String(frames||1),'-threads','2'];
 await run(ffmpeg,[...args,...(frames?['-c:v','libx264','-preset','veryfast','-crf','20','-r','24']:['-q:v','2']),key],dir);return key;
}
module.exports={VERSION,CAPTION_STYLE,decorate,htmlImage,captionAss,renderCards,newsFrame,wrapNews};
