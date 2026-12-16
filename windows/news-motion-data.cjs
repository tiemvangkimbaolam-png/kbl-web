'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {digest,clean,MEDIA_VERSION,timestamp,number,HOUR,isTime}=require('./news/core.cjs');
const {checkPhoto,localAsset}=require('./news/media.cjs');

const VERSION='kbl-news-motion-6.0-tradingview';
const CAPTION_STYLE='Style: News,Be Vietnam Pro,40,&H00FFFFFF,&H00BFD1EA,&H00432C10,&H00432C10,1,0,0,0,100,100,0,0,1,2,0,2,98,98,164,1';
const theme=Object.freeze({paper:'#fffdf7',peach:'#faf0dc',copper:'#6e1822',ink:'#2b1610',muted:'#6b4d3a',line:'#d5a349',tvBg:'#0f1722',tvSide:'#141e2c',tvGrid:'#1e2d3f',tvBorder:'#2b3e55',tvUp:'#089981',tvUpBright:'#2dd4bf',tvDown:'#f23645',tvDownBright:'#fb7185',tvFlat:'#eab308',tvText:'#f8fafc',tvSub:'#94a3b8',tvGold:'#eab308'});
const FPS=24, FADE=13, MAX=180-2*FADE, WIDTH=1080, HEIGHT=1920;
const formatDate=(at,time)=>timestamp(at,time?{hour:'2-digit',minute:'2-digit'}:{});
function signature() {
    return digest([VERSION,CAPTION_STYLE,theme,...[__filename,'news-layer-motion.cjs','news/core.cjs','news/media.cjs',
        'luxury-layout.cjs','cards.cjs','runtime/kbl-bulletin-captions.js','card-assets/BeVietnamPro-Regular.ttf','card-assets/BeVietnamPro-Bold.ttf']
        .map(name=>digest(fs.readFileSync(path.resolve(__dirname,name))))]);
}
function checkMedia(media, write, at, mediaRoot, allowFixture=false) {
    if (!isTime(at) || !media || media.version!==MEDIA_VERSION || (media.fixture!==false&&!allowFixture) || media.editionAt!==at ||
        !Array.isArray(media.segments) || media.segments.length<2 || media.segments.length>10) throw Error('Bản tin cần hồ sơ hình ảnh đã đóng băng.');
    const {hash,...rest}=media;
    if (hash!==digest(rest)||media.segments.map(s=>s.text).join(' ')!==write.script) throw Error('Hash hình ảnh hoặc lời đọc đã duyệt không khớp.');
    for (const row of media.segments) {
        if (row.photo) {
            if (row.price || row.topic!==row.photo.topic || !mediaRoot) throw Error('Hồ sơ cảnh ảnh không đúng loại.');
            const p=checkPhoto(row.photo);
            localAsset(mediaRoot,p.hash,p.ext);
        }
        if (row.type==='price'&&!['chart','comparison'].includes(row.price?.type) || row.type==='price-fact'&&row.price?.type!=='fact') throw Error('Cảnh giá thiếu mốc xác nhận.');
        if (row.price) {
            const p=row.price, points=p.points, last=points.at(-1);
            if ((!allowFixture&&p.fixture) || !['XAU/USD','VANG-VN'].includes(p.instrument) || p.unit!==(p.instrument==='XAU/USD'?'USD/oz':'VND/chỉ') ||
                typeof p.source!=='string' || !p.source || !/^https:\/\//.test(p.sourceUrl) ||
                !Number.isFinite(p.intervalMs) || p.intervalMs<1000 || !points.length || points.length>720 || !isTime(p.asOf) || p.asOf>at ||
                !isTime(p.from) || !isTime(p.to) || p.from>=p.to || p.to>at ||
                points.some((r,i)=>!isTime(r.at)||r.at<p.from||r.at>p.to||r.at>p.asOf||
                    (i>0&&(r.at<=points[i-1].at || (p.type==='chart'&&r.at-points[i-1].at>Math.max(p.intervalMs*1.75,1800000))))||!Number.isFinite(r.value)||r.value<=0) ||
                (p.type==='chart'&&points.length<3) || (p.type==='comparison'&&points.length!==2) ||
                (p.type==='fact'&&points.length!==1) || (p.type!=='fact'&&p.direction!==Math.sign(last.value-points[0].value))) throw Error('Giá đóng băng có chiều, đơn vị hoặc thời điểm không hợp lệ.');
        }
    }
    return hash;
}

function plan({timings,duration,media}) {
    if (!Number.isFinite(duration)||duration<10||duration>150||!timings?.length) throw Error('Thiếu audio/mốc chữ để chia cảnh.');
    let cursor=0;
    const anchors=media.segments.map((s,i)=>{
        const segment=s.text.split(/\s+/), audio=timings.slice(cursor,cursor+segment.length);
        if (audio.map(t=>t.text).join(' ')!==s.text || !Number.isFinite(audio[0]?.start)) throw Error('Mốc chữ của cảnh không khớp lời đọc.');
        cursor+=segment.length;
        return i===0?0:Math.floor(audio[0].start*FPS+1e-8);
    });
    const total=Math.round(duration*FPS);
    if (cursor!==timings.length) throw Error('Mốc chữ còn dư so với lời đọc.');
    const shots=[];
    for (let i=0;i<anchors.length;i++) {
        const start=anchors[i], end=anchors[i+1]??total, count=Math.ceil((end-start)/MAX);
        if (end-start<FADE+2) throw Error('Cảnh quá ngắn để chuyển cảnh và giữ mốc chữ.');
        for (let j=0;j<count;j++) {
            const at=start+Math.floor((end-start)*j/count), to=start+Math.floor((end-start)*(j+1)/count);
            // Finish blending INTO a chart before its narration starts. When
            // leaving a chart, keep it present through the last spoken frame.
            const nextIsPrice=j===count-1&&Boolean(media.segments[i+1]?.price);
            const begin=shots.length&&media.segments[i].price&&j===0?at-FADE:at;
            const fadeOut=to===total||nextIsPrice?0:FADE;
            shots.push({i,j,from:begin,frames:to-begin+fadeOut,limit:to,price:!!media.segments[i].price});
        }
    }
    return {total,shots};
}

const ffColor = name => '0x'+theme[name].slice(1);
const label = (p,time)=>formatDate(p.at,time);
function wrap(text, max, rows=3) {
    const out=[];
    for (let word of clean(text).split(' ')) {
        while (word.length>max) {out.push(word.slice(0,max));word=word.slice(max);}
        if (out.length && out.at(-1).length+word.length+1<=max && word) out[out.length-1]+=' '+word;
        else if (word) out.push(word);
    }
    return out.length>rows?[...out.slice(0,rows-1),out[rows-1].slice(0,max-1)+'…'].join('\n'):out.join('\n');
}
function raster(price, drawData=true) {
    const w=900,h=550,pixels=Buffer.alloc(w*h*3);
    const rgb=key=>Buffer.from(theme[key].slice(1),'hex');
    const bg=rgb('tvBg'), side=rgb('tvSide'), grid=rgb('tvGrid'), border=rgb('tvBorder');
    const up=rgb('tvUp'), upBright=rgb('tvUpBright'), down=rgb('tvDown'), downBright=rgb('tvDownBright'), flat=rgb('tvFlat'), white=rgb('tvText');
    const x0=176,x1=w-26, y0=32,y1=h-58;
    const put=(px,py,col)=>{if(px>=0&&px<w&&py>=0&&py<h)col.copy(pixels,(py*w+px)*3);};
    const blend=(px,py,col,alpha)=>{
        if(px<0||px>=w||py<0||py>=h||alpha<=0)return;
        const off=(py*w+px)*3,a=Math.min(1,alpha),ia=1-a;
        pixels[off]=Math.round(pixels[off]*ia+col[0]*a);
        pixels[off+1]=Math.round(pixels[off+1]*ia+col[1]*a);
        pixels[off+2]=Math.round(pixels[off+2]*ia+col[2]*a);
    };
    const fillRect=(ax,ay,bx,by,col)=>{
        const xStart=Math.max(0,ax),xEnd=Math.min(w-1,bx),yStart=Math.max(0,ay),yEnd=Math.min(h-1,by);
        for(let py=yStart;py<=yEnd;py++)for(let px=xStart;px<=xEnd;px++)col.copy(pixels,(py*w+px)*3);
    };
    fillRect(0,0,w-1,h-1,bg);
    fillRect(0,0,x0-5,y1,side);
    fillRect(0,y1+1,w-1,h-1,side);
    // Outer terminal frame & axes
    fillRect(0,0,w-1,1,border);fillRect(0,h-2,w-1,h-1,border);fillRect(0,0,1,h-1,border);fillRect(w-2,0,w-1,h-1,border);
    fillRect(x0-5,0,x0-4,y1,border);fillRect(0,y1,w-1,y1+1,border);

    const points=price.points, low=Math.min(...points.map(p=>p.value)), high=Math.max(...points.map(p=>p.value));
    const pad=high===low?Math.max(low*.002,.0001):(high-low)*.14;
    const min=low-pad,max=high+pad;
    const spanT=Math.max(1,price.to-price.from);
    const x=t=>Math.round(x0+(t-price.from)/spanT*(x1-x0));
    const y=v=>Math.round(y1-(v-min)/(max-min)*(y1-y0));
    function dot(a,b,color,r) {
        for(let u=Math.max(0,a-r);u<=Math.min(w-1,a+r);u++)
            for(let v=Math.max(0,b-r);v<=Math.min(h-1,b+r);v++) if ((u-a)**2+(v-b)**2<=r*r) color.copy(pixels,(v*w+u)*3);
    }
    function ring(a,b,color,rOuter,rInner) {
        for(let u=Math.max(0,a-rOuter);u<=Math.min(w-1,a+rOuter);u++)
            for(let v=Math.max(0,b-rOuter);v<=Math.min(h-1,b+rOuter);v++) {
                const d2=(u-a)**2+(v-b)**2;
                if(d2<=rOuter*rOuter&&d2>=rInner*rInner)color.copy(pixels,(v*w+u)*3);
            }
    }
    function segment(a,b,c,d,color,r) {
        const n=Math.max(Math.abs(c-a),Math.abs(d-b),1);
        for(let i=0;i<=n;i++) dot(Math.round(a+(c-a)*i/n),Math.round(b+(d-b)*i/n),color,r);
    }
    // TradingView dotted horizontal & vertical grid
    const ticks=Array.from({length:5},(_,i)=>max-(max-min)*i/4);
    for(const v of ticks){
        const gy=y(v);
        for(let px=x0;px<=x1;px++)if(px%6<3)put(px,gy,grid);
        fillRect(x0-10,gy,x0-5,gy+1,border);
    }
    for(let k=1;k<=4;k++){
        const gx=Math.round(x0+(x1-x0)*k/5);
        for(let py=y0;py<=y1;py++)if(py%6<3)put(gx,py,grid);
    }

    if(drawData && points.length){
        const first=points[0],last=points.at(-1),dir=Math.sign(last.value-first.value);
        const mainCol=dir>0?up:dir<0?down:flat, brightCol=dir>0?upBright:dir<0?downBright:flat;

        // 1. Glowing directional area gradient under the observed price curve
        const curveY=new Int32Array(w).fill(-1);
        for(let i=0;i<points.length;i++){
            const ax=x(points[i].at),ay=y(points[i].value);
            if(ax>=x0&&ax<=x1)curveY[ax]=ay;
            if(i>0){
                const px0=x(points[i-1].at),py0=y(points[i-1].value);
                const steps=Math.max(1,Math.abs(ax-px0));
                for(let s=0;s<=steps;s++){
                    const cx=Math.round(px0+(ax-px0)*s/steps),cy=Math.round(py0+(ay-py0)*s/steps);
                    if(cx>=x0&&cx<=x1)curveY[cx]=cy;
                }
            }
        }
        for(let px=x0;px<=x1;px++){
            const cy=curveY[px];
            if(cy<0)continue;
            const depth=Math.max(1,y1-cy);
            for(let py=cy;py<y1;py++){
                const t=(py-cy)/depth;
                blend(px,py,mainCol,0.28*Math.pow(1-t,1.55));
            }
        }

        // 2. Dashed live closing price reference line across terminal
        const lastY=y(last.value);
        for(let px=x0;px<=x1;px++)if(px%9<5)blend(px,lastY,brightCol,0.62);

        // 3. Real OHLC candlesticks when dense series (>= 16 observations)
        if(points.length>=16){
            const bucketCount=Math.min(34,Math.max(12,Math.floor(points.length/4)));
            const bucketMs=spanT/bucketCount;
            const halfBody=Math.max(3,Math.min(7,Math.floor((x1-x0)/(bucketCount*2.7))));
            const closes=[];
            for(let b=0;b<bucketCount;b++){
                const bFrom=price.from+b*bucketMs,bTo=b===bucketCount-1?price.to+1:price.from+(b+1)*bucketMs;
                const slice=points.filter(pt=>pt.at>=bFrom&&pt.at<bTo);
                if(!slice.length)continue;
                const o=slice[0].value,c=slice.at(-1).value;
                let hi=o,lo=o;
                for(const pt of slice){if(pt.value>hi)hi=pt.value;if(pt.value<lo)lo=pt.value;}
                const bull=c>o||(c===o&&(closes.length?c>=closes.at(-1).val:dir>=0));
                const cCol=bull?up:down, cBright=bull?upBright:downBright;
                const cx=Math.min(x1-halfBody-1,Math.max(x0+halfBody+1,Math.round(x((bFrom+Math.min(price.to,bTo))/2))));
                const yHi=y(hi),yLo=y(lo),yTop=Math.min(y(o),y(c)),yBot=Math.max(yTop+2,Math.max(y(o),y(c)));
                fillRect(cx,yHi,cx+1,yLo,cBright);
                fillRect(cx-halfBody,yTop,cx+halfBody,yBot,cCol);
                closes.push({cx,cy:y(c),val:c});
            }
            for(let i=1;i<closes.length;i++)segment(closes[i-1].cx,closes[i-1].cy,closes[i].cx,closes[i].cy,brightCol,1);
        } else {
            points.forEach((p,i)=>{
                if(i)segment(x(points[i-1].at),y(points[i-1].value),x(p.at),y(p.value),brightCol,2);
                dot(x(p.at),y(p.value),brightCol,5);
            });
        }

        // 4. High / Low callout rings & Live Close beacon
        let hiPt=points[0],loPt=points[0];
        for(const pt of points){if(pt.value>hiPt.value)hiPt=pt;if(pt.value<loPt.value)loPt=pt;}
        if(high>low){
            ring(x(hiPt.at),y(hiPt.value),upBright,7,4);
            ring(x(loPt.at),y(loPt.value),downBright,7,4);
        }
        dot(x(last.at),y(last.value),rgb('copper'),9);
        dot(x(last.at),y(last.value),brightCol,7);
        dot(x(last.at),y(last.value),white,3);
    }
    return {body:Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`),pixels]),ticks,w,h,y};
}

async function card({dir,ffmpeg,run,write,at,row,index,mediaRoot,fixture,preview}) {
    const key='news-card-'+index, filters=['[0:v]null[b0]'], args=['-f','lavfi','-i','color=c='+ffColor('paper')+':s=1080x1920'];
    let input=0, count=0, prev='b0';
    const apply=(f,extra='')=>{ const next='b'+(++count); filters.push('['+prev+']'+extra+f+'['+next+']'); prev=next; };
    const box=(x,y,w,h,c)=>apply(`drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${ffColor(c)}:t=fill`);
    function text(name,value,x,y,size,c='ink',bold=false) {
        const file=key+'-'+name+'.txt';
        fs.writeFileSync(path.join(dir,file),value,'utf8');
        apply(`drawtext=fontfile=news-fonts/${name==='image-credit'?'credit.ttf':bold?'BeVietnamPro-Bold.ttf':'BeVietnamPro-Regular.ttf'}:textfile=${file}:expansion=none:x=${x}:y=${y}:fontsize=${size}:fontcolor=${ffColor(c)}:line_spacing=12`);
    }
    function overlay(source,chain,x,y) {
        args.push('-i',source);
        const extra='pic'+(++input);
        filters.push('['+input+':v]'+chain+'['+extra+']');
        apply('overlay='+x+':'+y,'['+extra+']');
    }
    box(0,0,1080,110,'peach');box(64,380,952,2,'line');
    text('brand','KIM BẢO LÂM  /  TIN THỊ TRƯỜNG',72,37,30,'copper',true);
    text('headline',wrap(write.headline,34,3),72,154,50,'ink',true);
    text('at',fixture?'BẢN KIỂM THỬ · DỮ LIỆU MÔ PHỎNG':preview?'BẢN XEM THỬ · DỮ LIỆU LỊCH SỬ':formatDate(at,true)+'  ·  Giờ Việt Nam',72,330,25,'muted');
    box(64,1614,952,2,'line');
    box(55,1668,970,109,'ink');
    if (row.price) {
        const p=row.price, times=p.intervalMs<24*HOUR, first=p.points[0], last=p.points.at(-1);
        const diff=last.value-first.value, trend=Math.sign(diff), pct=first.value>0?(diff/first.value)*100:0;
        const hi=Math.max(...p.points.map(pt=>pt.value)), lo=Math.min(...p.points.map(pt=>pt.value));
        if (p.type==='chart') {
            const accent=trend>0?'tvUp':trend<0?'tvDown':'tvFlat';
            const pillBg=trend>0?'tvUp':trend<0?'tvDown':'tvBorder';
            const sign=diff>0?'+':'', arrow=diff>0?'▲ ':diff<0?'▼ ':'● ';
            box(82,436,900,162,'tvSide');
            box(82,436,900,5,accent);
            text('unit',p.instrument+'  ·  BIỂU ĐỒ BIẾN ĐỘNG GIÁ ('+p.unit+')',106,453,23,'tvGold',true);
            text('price',number(last.value)+' '+p.unit,106,492,44,'tvText',true);
            box(560,484,398,58,pillBg);
            text('delta',arrow+sign+number(diff)+' ('+sign+pct.toFixed(2).replace('.',',')+'%)',580,499,26,'tvText',true);
            text('ohlc','Mở: '+number(first.value)+'   ·   Đỉnh: '+number(hi)+'   ·   Đáy: '+number(lo)+'   ·   Biên độ: '+number(hi-lo),106,556,21,'tvSub');

            const graph=raster(p), ppm=key+'.ppm';
            fs.writeFileSync(path.join(dir,ppm),graph.body);
            overlay(ppm,'format=rgba',82,610);
            graph.ticks.forEach((v,i)=>text('tick-'+i,number(v),96,600+graph.y(v),21,'tvText',true));
            const midAt=Math.round((p.from+p.to)/2);
            const xlabels=times?[formatDate(p.from,true),formatDate(midAt,true),formatDate(p.to,true)]:[formatDate(p.from),formatDate(midAt),formatDate(p.to)];
            text('time-start',xlabels[0],262,1118,20,'tvSub',true);
            text('time-mid',xlabels[1],'605-tw/2',1118,20,'tvSub');
            text('time-end',xlabels[2],'952-tw',1118,20,'tvSub',true);
            text('points',p.points.length+' mốc quan sát · '+number(first.value)+' đến '+number(last.value)+' '+p.unit,82,1204,29,'ink',true);
        } else {
            const heading={comparison:'SO SÁNH HAI MỐC GIÁ',fact:'MỐC GIÁ ĐÃ XÁC MINH'}[p.type]||'DIỄN BIẾN GIÁ VÀNG';
            text('price',heading,80,436,43,'ink',true);
            text('unit',p.instrument+'  ·  '+p.unit+(p.seriesLabel?'  ·  '+p.seriesLabel:''),82,508,29,'copper',true);
            p.points.forEach((point,i)=>{
                box(82,620+i*222,916,165,'peach');
                text('stamp-'+i,label(point,times),120,650+i*222,32,'muted');
                text('val-'+i,number(point.value)+' '+p.unit,120,710+i*222,44,'ink',true);
            });
            text('short-data',p.type==='comparison'?'Hai mốc xác minh · Không có chuỗi liên tục':'Chưa đủ chuỗi để xác nhận chiều giá',82,1100,31,'muted');
        }
        box(82,1278,900,218,'peach');
        box(82,1278,6,218,'copper');
        text('source',wrap('Nguồn: '+p.source+' · '+new URL(p.sourceUrl).hostname,54,2),106,1298,27,'ink',true);
        text('asof','Dữ liệu tính đến '+formatDate(p.asOf,p.asOfPrecision!=='day'),106,1386,25,'muted');
        text('period','Khoảng đo '+formatDate(p.from,times)+' – '+formatDate(p.to,times),106,1438,24,'muted');
    } else if (row.photo) {
        const p=row.photo;
        const host=new URL(p.sourceUrl).hostname.replace(/^www\./,'');
        const sourceLabel=host==='commons.wikimedia.org'?'Wikimedia Commons':host==='flickr.com'?'Flickr':host==='rawpixel.com'?'Rawpixel':host==='wordpress.org'?'WordPress Photos':host==='stocksnap.io'?'StockSnap':host;
        overlay(localAsset(mediaRoot,p.hash,p.ext),'scale=916:709:force_original_aspect_ratio=decrease,pad=916:709:(ow-iw)/2:(oh-ih)/2:'+ffColor('peach')+',setsar=1',82,470);
        text('context','ẢNH MINH HỌA',82,1215,29,'copper',true);
        text('image-credit',wrap(p.creator+' · '+sourceLabel+' · '+p.license.name,60,3),82,1285,24,'muted');
        text('source-title',wrap(p.title+' · '+p.changes,61,3),82,1400,24,'muted');
    } else {
        box(82,468,916,650,'peach');
        const heading=row.type==='scenario'?'KỊCH BẢN THAM KHẢO':row.type==='missing'?'CHƯA ĐỦ CHUỖI GIÁ':'BỐI CẢNH THỊ TRƯỜNG';
        text('context',heading,115,527,39,'copper',true);
        text('detail',wrap(row.text,40,8),115,648,34);
        const hosts=[...new Set(write.claims.map(c=>new URL(c.sourceUrl).hostname))];
        if(hosts.length)text('context-source',wrap(hosts.join(' · '),60,3),82,1250,25,'muted');
    }
    const out='news-raw-'+index+'.jpg';
    await run(ffmpeg,['-y','-nostdin','-filter_complex_threads','1',...args,'-filter_complex',filters.join(';'),'-map','['+prev+']',
        '-frames:v','1','-threads','1','-q:v','2',out],dir);
    return out;
}

async function render({dir,ffmpeg,run,write,timings,duration,at,media,mediaRoot,allowFixture=false,audioFile='voice.mp3'}) {
    const hash=checkMedia(media,write,at,mediaRoot,allowFixture), {total,shots}=plan({timings,duration,media});
    const fontDir=path.join(dir,'news-fonts');
    fs.mkdirSync(fontDir,{recursive:true});
    for(const font of ['BeVietnamPro-Regular.ttf','BeVietnamPro-Bold.ttf']) fs.copyFileSync(path.join(__dirname,'card-assets',font),path.join(fontDir,font));
    fs.copyFileSync(process.platform==='win32'?'C:/Windows/Fonts/arial.ttf':path.join(fontDir,'BeVietnamPro-Regular.ttf'),path.join(fontDir,'credit.ttf'));
    fs.writeFileSync(path.join(dir,'news-media.json'),JSON.stringify(media,null,2));
    const cards=[];
    for (const [index,row] of media.segments.entries()) {
        cards.push(await card({dir,ffmpeg,run,write,at,row,index,mediaRoot,fixture:media.fixture,preview:media.preview}));
    }
    const rawClips=await require('./news-layer-motion.cjs').renderShots({dir,ffmpeg,run,write,media,shots,cards,FPS,theme,raster,wrap});
    const layout=require('./luxury-layout.cjs'),frames=[],clips=[];
    for(let i=0;i<media.segments.length;i++){
      frames.push(await layout.newsFrame({dir,ffmpeg,run,write,at,index:i,total:media.segments.length,preview:media.preview||media.fixture}));
      await layout.wrapNews({dir,ffmpeg,run,source:cards[i],frame:frames[i],key:'news-card-'+i+'.jpg'});
    }
    for(let i=0;i<shots.length;i++)clips.push(await layout.wrapNews({dir,ffmpeg,run,source:rawClips[i],frame:frames[shots[i].i],key:'luxury-clip-'+i+'.mp4',frames:shots[i].frames}));
    const args=clips.flatMap(file=>['-i',file]);
    const filters=shots.map((shot,i)=>`[${i}:v]setpts=PTS-STARTPTS,setsar=1,format=yuv420p[v${i}]`);
    let prev='v0';
    for(let i=1;i<shots.length;i++){
        const next='x'+i;
        const transition=shotTransition(shots,i);
        filters.push(`[${prev}][v${i}]xfade=transition=${transition}:duration=${(FADE/FPS).toFixed(6)}:offset=${(shots[i].from/FPS).toFixed(6)}[${next}]`);
        prev=next;
    }
    filters.push(`[${prev}]subtitles=filename=captions.ass:fontsdir=card-fonts[v]`);
    const maxRate=Math.min(1150,Math.floor(145000/duration)-100);
    await run(ffmpeg,['-y','-nostdin','-filter_complex_threads','1',...args,'-i',audioFile,'-filter_complex',filters.join(';'),
        '-map','[v]','-map',shots.length+':a','-frames:v',String(total),'-t',String(duration),'-c:v','libx264','-threads','2',
        '-preset','veryfast','-crf','22','-maxrate',maxRate+'k','-bufsize',maxRate*2+'k','-pix_fmt','yuv420p','-color_range','tv',
        '-c:a','aac','-b:a','128k','-af','apad','-movflags','+faststart','video.building.mp4'],dir);
    return {building:path.join(dir,'video.building.mp4'),posters:media.segments.map((_,i)=>path.join(dir,'news-card-'+i+'.jpg')),mediaHash:hash};
}
function shotTransition(shots,i){return shots[i].price||shots[i-1].price||shots[i].i===shots[i-1].i?'fade':i%2?'smoothleft':'smoothright';}
module.exports={VERSION,CAPTION_STYLE,theme,signature,plan,checkMedia,render,raster,wrap,shotTransition};
