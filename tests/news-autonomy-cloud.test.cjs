'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const core=require('../windows/news/core.cjs');
const motion=require('../windows/news-motion-data.cjs');
const media=require('../windows/news/media.cjs');
const sources=require('../windows/news/sources.cjs');
const {allowedURL,publicV4}=require('../windows/news/http.cjs');
const {candidates,goldHold,openState}=require('../windows/news/schedule.cjs');
const {connectModels,editorial}=require('../windows/news/models.cjs');
const {createRunner,bundleToJob}=require('../windows/news/runner.cjs');
const {renderStaged}=require('../windows/news/staged.cjs');

const MIN=60_000, at=Date.parse('2026-11-29T01:30:00Z'), from=at-15*MIN, url='https://www.federalreserve.gov/feeds/test';
const feed={instrument:'XAU/USD',unit:'USD/oz',source:'Nguồn mô phỏng',sourceUrl:'https://example.com/gold',asOf:at,intervalMs:MIN,usePermitted:true,
    points:Array.from({length:16},(_,i)=>({at:from+i*MIN,value:4000-i*4}))};
const window={from,to:at,instrument:feed.instrument,unit:feed.unit};
const evidence={id:'official-test',sourceId:'fed',publisher:'www.federalreserve.gov',url,publishedAt:at-5*MIN,
    title:'Federal Reserve releases notes on monetary policy',excerpt:'The committee released its policy statement at the scheduled time.'};
const claim={fact:'Ủy ban công bố tuyên bố chính sách đúng lịch.',sourceUrl:url,quote:'released its policy statement at the scheduled time'};
const raw={headline:'Tin thị trường Kim Bảo Lâm',summary:'Ủy ban đã công bố tuyên bố chính sách theo lịch. Đây là thông tin nền của bản tin thị trường.',
    segments:[{type:'context',text:'Kim Bảo Lâm mời anh chị xem thông tin thị trường hôm nay.'},{type:'context',text:'Ủy ban đã công bố tuyên bố chính sách theo đúng lịch dự kiến.'}],claims:[claim]};
const photoURL='https://commons.wikimedia.org/wiki/File:Oil_tanker_photograph.png';
const temp=(t,prefix)=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),prefix));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;};

test('window clamps samples, preserves numeric order/direction, and distinguishes comparison and missing',()=>{
    const price=core.selectPrice(feed,window,at);
    assert.equal(price.type,'chart');
    assert.equal(price.direction,-1);
    assert.deepEqual(price.points.map(p=>p.value),feed.points.map(p=>p.value));
    assert.equal(core.selectPrice({...feed,points:[feed.points[0],feed.points.at(-1)]},window,at).type,'comparison');
    assert.equal(core.selectPrice({...feed,points:feed.points.slice(6,9)},window,at).type,'fact');
    assert.equal(core.selectPrice(feed,{...window,from:from-86400000,to:at-86400000},at).type,'missing');
    assert.equal(core.selectPrice({...feed,asOf:at+1},window,at).type,'missing');
    assert.throws(()=>core.selectPrice({...feed,points:[feed.points[2],feed.points[1]]},window,at),/tăng dần/);
    assert.throws(()=>core.selectPrice({...feed,fixture:true},window,at),/Feed/);
    assert.equal(core.selectPrice({...feed,points:feed.points.filter((p,i)=>i<3||i>12)},window,at).type,'comparison');
    assert.equal(core.selectPrice({...feed,points:feed.points.map(p=>({...p,value:4000}))},window,at).direction,0);
});

test('drop detector stays off by default and rejects stale, unlicensed, gapped, reversed and too-small moves',()=>{
    const policy={enabled:true,minutes:15,percent:1};
    assert.equal(core.detectDrop({},feed,at),null);
    assert.equal(core.detectDrop(policy,{...feed,usePermitted:false},at),null);
    assert.equal(core.detectDrop(policy,{...feed,fixture:true},at),null);
    assert.equal(core.detectDrop(policy,feed,at+3*MIN),null);
    assert.equal(core.detectDrop(policy,{...feed,points:feed.points.slice(2)},at),null);
    assert.equal(core.detectDrop(policy,{...feed,points:feed.points.map((p,i)=>({...p,value:4000+i*4}))},at),null);
    assert.equal(core.detectDrop({...policy,percent:4},feed,at),null);
    assert.equal(core.detectDrop(policy,feed,at).percent.toFixed(2),'1.50');
    assert.throws(()=>core.detectorPolicy({enabled:true,minutes:15,percent:0.05}),/giới hạn/);
    assert.equal(candidates({at,items:[],events:[],feed,detector:policy}).some(x=>x.type==='drop'),false);
});

test('hard gate rejects unchecked price movement and quotes absent from fetched evidence',()=>{
    const prices=[core.selectPrice(feed,window,at)];
    assert.throws(()=>core.validatedWrite({...raw,summary:'Thị trường: Giá vàng giảm sâu trong ngày sau dữ liệu công bố.'},[evidence],prices),/tăng\/giảm/);
    assert.throws(()=>core.validatedWrite({...raw,claims:[{...claim,quote:'a fabricated quote from the wrong source'}]},[evidence],prices),/Trích dẫn/);
    assert.throws(()=>core.validatedWrite({...raw,segments:[raw.segments[0],{type:'context',text:'Giá vàng thế giới đã lao dốc ngay sau khi có tin.'}]},[evidence],prices),/cảnh dữ liệu/);
    const w=core.validatedWrite({...raw,segments:[raw.segments[0],{type:'price',priceIndex:0},raw.segments[1]]},[evidence],prices);
    assert.match(w.write.script,/giảm từ 4\.000 xuống 3\.940/);
    assert.equal(w.segments[1].price.direction,-1);
    const fact=core.validatedWrite({...raw,segments:[raw.segments[0],{type:'price-fact',priceIndex:0}]},[evidence],prices);
    assert.equal(fact.segments[1].price.points.length,1);
    assert.equal(fact.segments[1].price.direction,null);
});

test('CPI and jobs calendars handle DST; event update requires dated official release and post-release clock',()=>{
    assert.equal(new Date(sources.easternStamp('20261210T083000')).toISOString(),'2026-12-10T13:30:00.000Z');
    assert.equal(new Date(sources.easternStamp('20260710T083000')).toISOString(),'2026-07-10T12:30:00.000Z');
    assert.equal(sources.easternStamp('20260308T023000'),null);
    const date=sources.easternStamp('20261210T083000');
    const event={id:'event-cpi',type:'cpi',at:date,url:'https://www.bls.gov/schedule/news_release/cpi.htm',title:'Consumer Price Index'};
    const release={...evidence,id:'gov-cpi',publishedAt:date-20*MIN,sourceId:'cpi',url:'https://www.bls.gov/news.release/archives/cpi_12102026.htm'};
    assert.equal(sources.releaseFor(event,[release],date-1),null);
    assert.equal(sources.releaseFor(event,[{...release,url:'https://www.bls.gov/forecast'}],date+MIN),undefined);
    assert.equal(sources.releaseFor(event,[release],date+MIN),release);
    const pre=candidates({at:date-65*MIN,items:[release],events:[event]});
    assert.equal(pre[0].type,'event-preview');
    assert.equal(pre[0].notBefore,date-60*MIN);
    assert.equal(candidates({at:date+MIN,items:[release],events:[event]})[0].type,'event-update');
});

test('08:30 daily and Sunday 18:00 outlook prepare early; gold windows are explicit',()=>{
    assert.equal(candidates({at:at-11*MIN,items:[evidence],events:[]}).length,0);
    assert.equal(candidates({at:at,items:[evidence],events:[]})[0].type,'daily');
    const weekly=Date.parse('2026-11-29T11:00:00Z');
    assert.equal(candidates({at:weekly-2*MIN,items:[evidence],events:[]})[0].notBefore,weekly);
    assert.equal(candidates({at:weekly+86400000,items:[evidence],events:[]}).length,0);
    for(const s of ['01:00','06:00','12:30']) assert.equal(goldHold(Date.parse('2026-11-29T'+s+':00Z')),true);
    assert.equal(goldHold(at),false);
});

test('breaking candidate needs independent publishers; SQLite gate deduplicates and holds unknown across restart',t=>{
    const title='Strait of Hormuz closed after emergency decision', first={...evidence,title}, second={...first,id:'second',publisher:'www.eia.gov'};
    assert.equal(sources.breakingCandidates([first,{...first,id:'dup'}],at).length,0);
    assert.equal(sources.breakingCandidates([first,second],at).length,1);
    const db=path.join(temp(t,'news-state-'),'state.sqlite');
    const [candidate]=candidates({at,items:[evidence],events:[]});
    let state=openState(db);
    assert.equal(state.admit(candidate,at),true);
    state.mark(candidate.id,'ready',at);
    assert.equal(state.admit(candidate,at),false);
    assert.equal(state.reserve(candidate.id,at-MIN),false);
    assert.equal(state.reserve(candidate.id,at),true);
    state.close();
    state=openState(db);
    try {assert.equal(state.reserve(candidate.id,at+90*MIN),false);assert.equal(state.ready(at).length,0);
        assert.equal(state.db.prepare('SELECT state FROM news_editions WHERE id=?').get(candidate.id).state,'handoff-unknown');
    } finally {state.close();}
});

test('media permits exact origin, rejects private/reserved IPs, redirects/traversal hosts, SVG and mismatched licenses',()=>{
    for(const ip of ['127.0.0.1','169.254.169.254','10.5.9.8','0.0.0.0','192.168.2.1','172.16.0.1','198.18.1.1','192.0.2.3','::1','::ffff:8.8.8.8'])assert.equal(publicV4(ip),false,ip);
    assert.equal(publicV4('8.8.8.8'),true);
    for(const href of ['http://upload.wikimedia.org/x','https://upload.wikimedia.org.evil/a',
        'https://user@upload.wikimedia.org/a','https://upload.wikimedia.org/a/../foo','https://upload.wikimedia.org/a/%252e%252e/foo',
        'https://upload.wikimedia.org/a/%2Fsecret','https://upload.wikimedia.org/a#fragment']) {
        assert.throws(()=>allowedURL(href,['upload.wikimedia.org']),undefined,href);
    }
    assert.throws(()=>media.dimensions(Buffer.from('<svg></svg>'),'image/png'),/JPEG\/PNG/);
    const meta={LicenseShortName:{value:'CC BY 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},Artist:{value:'Artist'}};
    assert.equal(media.licenseInfo(meta).id,'by');
    assert.equal(media.licenseInfo({...meta,LicenseShortName:{value:'CC BY-SA 4.0'}}),null);
});

test('Openverse fixture checks original Commons metadata, uses correct query and persists hashed photo plus credits',async t=>{
    const root=temp(t,'news-images-'), visited=[];
    const png=Buffer.alloc(36);
    Buffer.from([137,80,78,71,13,10,26,10]).copy(png);
    png.write('IHDR',12);png.writeUInt32BE(650,16);png.writeUInt32BE(450,20);
    const candidate={source:'wikimedia',title:'Photo of an oil tanker',foreign_landing_url:photoURL,license:'by',license_version:'4.0'};
    const request=async u=>{
        visited.push(u);
        const host=new URL(u).hostname;
        if(host==='api.openverse.org') return {bytes:Buffer.from(JSON.stringify({results:[{...candidate,title:'Tanker oil painting'},candidate]}))};
        if(host==='commons.wikimedia.org')return {bytes:Buffer.from(JSON.stringify({query:{pages:[{title:'File:Oil tanker photograph.png',imageinfo:[{
            mime:'image/png',mediatype:'BITMAP',url:'https://upload.wikimedia.org/wikipedia/commons/example.png',extmetadata:{
                Artist:{value:'<span>A. Photographer</span>'},LicenseShortName:{value:'CC BY 4.0'},
                LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},ImageDescription:{value:'A photograph of an oil tanker underway.'}}}]}]}}))};
        return {bytes:png,type:'image/png'};
    };
    const first=await media.findPhoto('shipping',{root,request,now:at});
    assert.equal(first.label,'Ảnh minh họa');
    assert.equal(visited.length,3);
    assert.equal(new URL(visited[0]).searchParams.get('q'),'oil tanker');
    assert.equal(first.creator,'A. Photographer');
    assert.equal(first.hash,core.digest(png));
    assert.deepEqual(await media.findPhoto('shipping',{root,request,now:at+MIN}),first);
    const frozen=media.freezeMedia({editionAt:at,segments:[{type:'context',text:'Thông tin tàu chở dầu.',topic:'shipping'}],photos:{shipping:first}});
    assert.match(media.credits(frozen)[0],/Wikimedia|wikimedia/);
    const cached=media.localAsset(root,first.hash,first.ext);
    fs.appendFileSync(cached,'bad');
    assert.throws(()=>media.localAsset(root,first.hash,first.ext),/Hash/);
});

test('Gemini/Groq reviewer identity must differ; approval fail-closes and retry uses distinct writer',async()=>{
    assert.throws(()=>connectModels({writer:{provider:'gemini',model:'models/gemini-flash'},reviewer:{provider:'gemini',model:'gemini-flash'}},
        {env:{GEMINI_API_KEY:'fixture'}}),/model duyệt riêng/);
    const models={
        write:async()=>({model:{provider:'groq',model:'writer-model-fixture'},result:raw}),
        review:async()=>({model:{provider:'gemini',model:'review-model-fixture'},result:{approved:false,reason:'Thiếu đối chiếu.'}})
    };
    await assert.rejects(editorial({type:'daily',editionAt:at,evidence:[evidence],prices:[]},models),/chưa qua model/);
});

test('standalone runner writes a staged bundle and does not resend a lost handoff',async t=>{
    const root=temp(t,'news-runner-'), video=path.join(root,'fixture.mp4');fs.writeFileSync(video,'fixture');
    let sends=0;
    const hooks={clock:()=>at,sources:{items:async()=>[evidence],events:async()=>[]},
        models:{write:async()=>({model:{provider:'gemini',model:'fixture-writer'},result:raw}),
            review:async()=>({model:{provider:'groq',model:'fixture-reviewer'},result:{approved:true,reason:'Đủ bằng chứng ghi trong lịch.'}})},
        render:async({manifest})=>({mediaHash:manifest.hash,videoHash:core.digest(fs.readFileSync(video)),video}),
        existingPipeline:async()=>{sends++;throw Error('mất phản hồi');}};
    let runner=createRunner({root},hooks);
    const status=await runner.tick();
    assert.equal(status.state,'ready');
    const bundle=JSON.parse(fs.readFileSync(path.join(root,'ready',status.id+'.json'),'utf8'));
    assert.equal(bundleToJob(bundle).story.newsPolicy,'api-local-news-v1');
    assert.throws(()=>bundleToJob({...bundle,manifest:{...bundle.manifest,fixture:true}}),/xác minh/);
    runner.close();runner=createRunner({root},hooks);await runner.tick();runner.close();
    assert.equal(sends,1);
});

test('chart cuts track word boundaries, cap shot length, and reject modified frozen media',()=>{
    const {write,segments}=core.validatedWrite({...raw,segments:[raw.segments[0],{type:'price',priceIndex:0},raw.segments[1]]},[evidence],[core.selectPrice(feed,window,at)]);
    const frozen=media.freezeMedia({editionAt:at,segments});
    const timings=write.script.split(' ').map((text,i)=>({text,start:i*.55,end:i*.55+.4}));
    const duration=Math.ceil(timings.at(-1).end+1), shots=motion.plan({timings,duration,media:frozen}).shots;
    assert.ok(shots.filter(x=>x.price).length>=2);
    assert.ok(shots.every(s=>s.frames<=180+26));
    assert.equal(motion.checkMedia(frozen,write,at),frozen.hash);
    const changed=structuredClone(frozen);changed.segments[1].price.points[0].value=5;
    assert.throws(()=>motion.checkMedia(changed,write,at),/Hash/);
});

test('actual FFmpeg smoke renders chart and speech-track fixture, validates and reuses matching bytes',{timeout:90000},async t=>{
    if(spawnSync('ffmpeg',['-version']).status!==0||spawnSync('ffprobe',['-version']).status!==0)return t.skip('FFmpeg tools unavailable');
    const root=temp(t,'news-ffmpeg-'), audio=path.join(root,'fixture.mp3');
    const r=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=240:duration=12',audio],{encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);
    const {write,segments}=core.validatedWrite({...raw,segments:[{type:'price',priceIndex:0},raw.segments[0]]},[evidence],[core.selectPrice(feed,window,at)]);
    const frozen=media.freezeMedia({editionAt:at,segments,fixture:true});
    const fakeSpeech=async plan=>({file:audio,voiceProfile:'fixture-tone',duration:12,timingMode:'word-boundaries',
        timings:plan.text.split(' ').map((text,i)=>({text,start:i*.24,end:i*.24+.20}))});
    const opts={root,write,manifest:frozen,allowFixture:true,prepare:fakeSpeech,voiceId:'fixture-tone'};
    const out=await renderStaged(opts);
    assert.deepEqual(out.codecs,['h264','yuv420p','aac']);
    assert.equal(out.width,1080);assert.equal(out.height,1920);
    assert.equal((await renderStaged(opts)).videoHash,out.videoHash);
    fs.appendFileSync(out.video,'bad');
    await assert.rejects(renderStaged(opts),/cache/);
});

test('only new versioned news receives the price-slot hold and attribution captions',async()=>{
    const {isFrozenNews,newsNearGold,publicNewsCredits}=await import('../lib/kbl/news-public.mjs');
    const {captionFor}=await import('../lib/kbl/social-caption.mjs');
    const original={id:'test',kind:'news',editionAt:at,newsPolicy:'api-local-news-v1'};
    assert.equal(isFrozenNews(original),false);
    assert.match(captionFor(original,raw,'threads'),/Đồ họa local/);
    const price=core.selectPrice(feed,window,at);
    const {write,segments}=core.validatedWrite({...raw,segments:[{type:'price',priceIndex:0},raw.segments[0]]},[evidence],[price]);
    const updated={...original,newsMediaVersion:1,newsMedia:media.freezeMedia({editionAt:at,segments})};
    assert.equal(isFrozenNews(updated),true);
    assert.equal(newsNearGold(Date.parse('2026-11-29T12:25:00Z')),true);
    assert.deepEqual(publicNewsCredits(updated),[{title:feed.source,sourceUrl:feed.sourceUrl,kind:'price'}]);
    const caption=captionFor(updated,write,'threads');
    assert.ok(caption.length<=500);
    assert.match(caption,/Dữ liệu giá/);
    assert.match(caption,/\/tin-tuc\/test/);
});

test('existing Windows render entry uses frozen news visuals with the original bridge contract',{timeout:90000},async t=>{
    if(spawnSync('ffmpeg',['-version']).status!==0||spawnSync('ffprobe',['-version']).status!==0)return t.skip('FFmpeg tools unavailable');
    const root=temp(t,'news-bridge-'), audio=path.join(root,'fixture.mp3');
    const r=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=230:duration=12',audio],{encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);
    const voice=require('../windows/runtime/kbl-bulletin-voice.js');
    const original={prepare:voice.prepare,available:voice.available};
    t.after(()=>Object.assign(voice,original));
    voice.available=()=>({ready:true});
    voice.prepare=async plan=>({file:audio,voiceProfile:'fixture-tone',duration:12,timingMode:'word-boundaries',
        timings:plan.text.split(' ').map((text,i,a)=>({text,start:i*12/a.length,end:(i+.85)*12/a.length}))});
    const {composeNewsDraft}=await import('../lib/kbl/news-local-core.mjs');
    const I=require('../windows/news-integrated.cjs');
    const price=core.selectPrice(feed,window,at),fact='Giá vàng thế giới trong kiểm thử giảm từ 4.000 đến 3.940 USD/oz theo các mốc quan sát kiểm thử.';
    const write=composeNewsDraft({headline:raw.headline,claims:[{fact,quote:'4.000 đến 3.940 USD/oz',sourceUrl:feed.sourceUrl},claim]},[{url:feed.sourceUrl,text:fact},{url,text:evidence.excerpt}]);
    write.priceVisual={claimIndex:0,price};
    const segments=I.segmentsFor(write),manifest=media.freezeMedia({editionAt:at,segments});
    const cache=path.join(root,'news-openverse','editions',core.digest([I.POLICY,'news-fixture',at,write])+'.json');
    media.atomic(cache,JSON.stringify(manifest));
    const cards=[Buffer.from('older card A'),Buffer.from('older card B')], hashes=cards.map(core.digest), uploaded=[];
    const bridge={async request(route,method,bytes){
        if(method==='GET')return {bytes:cards[hashes.findIndex(hash=>route.includes(hash))]};
        uploaded.push(route);return {assetId:core.digest(bytes)};
    }};
    const job={id:'render-fixture',storyId:'news-fixture',context:{story:{kind:'news',newsPolicy:core.POLICY,newsVisualPolicy:I.POLICY,id:'news-fixture',editionAt:at},
        outputs:{write,image:{rows:hashes.map(assetId=>({assetId}))}}}};
    const result=await require('../windows/render.cjs').render({job,lease:'fixture',bridge,config:{renderer:'ffmpeg'},workDir:root});
    assert.equal(result.newsMediaHash,manifest.hash);
    assert.equal(result.posterIds.length,manifest.segments.length);
    assert.equal(uploaded.filter(route=>route.includes('purpose=video-temp')).length,1);
});
