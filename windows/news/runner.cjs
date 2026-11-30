'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {setTimeout:sleep}=require('node:timers/promises');
const {collectSources}=require('./sources.cjs');
const {connectModels,editorial}=require('./models.cjs');
const {findPhoto,freezeMedia,credits,atomic}=require('./media.cjs');
const {POLICY,digest,verifyFeed,detectorPolicy,MINUTE}=require('./core.cjs');
const {openState,candidates}=require('./schedule.cjs');
const {renderStaged}=require('./staged.cjs');
const {piperVoice}=require('./piper.cjs');

const bundleFile=(root,id)=>path.join(root,'ready',id+'.json');
async function readFeed(config, at) {
    if (!config?.file || typeof config.allowedSourceUrl!=='string' || config.usePermitted!==true || typeof config.rightsNote!=='string' ||
        config.rightsNote.trim().length<12) return null;
    try {
        const stat=fs.lstatSync(config.file);
        if (!stat.isFile()||stat.size>2_000_000) return null;
        const feed=verifyFeed(JSON.parse(fs.readFileSync(config.file,'utf8')));
        if (feed.sourceUrl!==new URL(config.allowedSourceUrl).href || feed.asOf>at ||
            feed.points.some(p=>new URL(p.sourceUrl).hostname!==new URL(feed.sourceUrl).hostname)) return null;
        return feed;
    } catch { return null; }
}
function bundleToJob(bundle) {
    if (bundle?.policy!==POLICY || bundle.manifest.fixture!==false || bundle.manifest.preview!==false || bundle.review.approved!==true ||
        bundle.review.writeHash!==digest(bundle.write) || bundle.render.mediaHash!==bundle.manifest.hash ||
        !/^[a-f0-9]{32}$/.test(bundle.id)) throw Error('Gói tin chưa xác minh hoặc chỉ là dữ liệu thử.');
    return { story:{id:bundle.id,kind:'news',newsPolicy:POLICY,newsMediaVersion:1,newsEdition:bundle.type,
        editionAt:bundle.editionAt,newsMedia:bundle.manifest},
        outputs:{write:bundle.write}, publicCredits:bundle.credits };
}
function createRunner(config, hooks={}) {
    const clock=hooks.clock||Date.now, root=path.resolve(config.root||'kbl-news-work');
    const mediaRoot=path.join(root,'news-media-cache');
    fs.mkdirSync(root,{recursive:true,mode:0o700});
    detectorPolicy(config.detector);
    const state=openState(path.join(root,'news.sqlite'));
    const sources=hooks.sources||collectSources({extraFeeds:config.extraFeeds||[]});
    const getFeed=hooks.readFeed||readFeed, photo=hooks.findPhoto||findPhoto, render=hooks.render||renderStaged;
    const narration=config.voice?.engine==='piper'?piperVoice(config.voice):{};
    let pending, lastPrune=-Infinity;
    async function build(candidate) {
        const models=hooks.models||connectModels(config.models);
        const {write,segments,review}=await editorial(candidate,models);
        const topics=[...new Set(segments.filter(r=>r.topic).map(r=>r.topic))].slice(0,3);
        const photos=Object.fromEntries(await Promise.all(topics.map(async t=>[t,await photo(t,{root:mediaRoot,now:clock(),inspect:models.inspectPhoto||(()=>false)})])));
        const editionAt=Math.max(candidate.editionAt,...candidate.prices.map(p=>p.asOf),...candidate.evidence.map(x=>x.publishedAt));
        const manifest=freezeMedia({editionAt,segments,photos});
        if (!hooks.render && config.voice?.engine!=='piper' && config.voice?.engine!=='existing-edge') throw Error('Chưa chọn giọng đọc đã cấu hình.');
        const media=await render({root:path.join(root,'render'),mediaRoot,manifest,write,
            ffmpeg:config.ffmpeg,ffprobe:config.ffprobe,ttsRuntimeDir:config.ttsRuntimeDir,...narration});
        const bundle={id:candidate.id,type:candidate.type,editionAt,expiresAt:candidate.expiresAt,policy:POLICY,
            write,review,manifest,render:media,credits:credits(manifest),evidence:candidate.evidence};
        return bundle;
    }
    async function handoff(at) {
        if (!hooks.existingPipeline) return;
        for(const row of state.ready(at)) {
            let bundle, job;
            try {
                bundle=JSON.parse(fs.readFileSync(bundleFile(root,row.id),'utf8'));
                job=bundleToJob(bundle);
                if (job.story.id!==row.id || bundle.expiresAt!==row.expires ||
                    bundle.render.videoHash!==digest(fs.readFileSync(bundle.render.video))) continue;
            } catch { continue; }
            if (!state.reserve(row.id,clock())) continue;
            try {
                const outcome=await hooks.existingPipeline({job,bundle,mediaRoot,idempotencyKey:row.id});
                if (outcome?.accepted===true&&outcome.storyId===row.id) state.handed(row.id,'handed-off');
                else if (outcome?.notSubmitted===true) state.handed(row.id,'rejected');
            } catch {} // A failed/unknown handoff may already have reached the existing pipeline.
            break;
        }
    }
    async function tick() {
        const at=clock();
        if (at-lastPrune>=24*60*MINUTE) {state.prune(at);lastPrune=at;}
        // A crash after the atomic bundle write can recover the staged file.
        for (const row of state.recoverable(at)) {
            try {
                const stored=JSON.parse(fs.readFileSync(bundleFile(root,row.id),'utf8'));
                if (bundleToJob(stored).story.id===row.id && stored.expiresAt===row.expires &&
                    stored.render.videoHash===digest(fs.readFileSync(stored.render.video))) state.mark(row.id,'ready',at);
            } catch {}
        }
        await handoff(at);
        const [items,events,feed]=await Promise.all([sources.items(at),sources.events(at),getFeed(config.feed,at)]);
        const upcoming=candidates({at,items,events,feed,detector:config.detector});
        const urgent=new Set(['event-preview','event-update','drop','breaking']);
        const next=upcoming.find(c=>urgent.has(c.type)&&state.admit(c,at)) || state.retry(at) ||
            upcoming.find(c=>!urgent.has(c.type)&&state.admit(c,at));
        if (!next) return {state:'idle'};
        try {
            const bundle=await build(next);
            atomic(bundleFile(root,next.id),JSON.stringify(bundle,null,2));
            state.mark(next.id,'ready',clock());
            await handoff(clock());
            return {state:'ready',id:next.id,type:next.type};
        } catch (e) {
            // Provider/network failures stay visible. The runner does not
            // switch to browser sessions or manufacture a review.
            const reason=String(e.message||'Chưa hoàn thành bản tin.').slice(0,280);
            if (/Model tin không phản hồi|Model tin trả HTTP (?:429|5\d\d)|VOICE_WAIT/.test(reason) &&
                state.defer(next.id,clock(),reason)) return {state:'delayed',id:next.id,type:next.type,reason};
            state.mark(next.id,'rejected',clock(),reason);
            return {state:'held',id:next.id,type:next.type,reason};
        }
    }
    return { tick() {
        if (!pending) pending=tick().finally(()=>{pending=null;});
        return pending;
    }, close:()=>state.close() };
}
async function runCli() {
    const configPath=process.argv[2];
    if (!configPath) throw Error('Dùng node windows/news/runner.cjs <config.json> [--once]');
    const config=JSON.parse(fs.readFileSync(configPath,'utf8'));
    const runner=createRunner(config);
    const stop=new AbortController();
    process.once('SIGINT',()=>stop.abort());
    process.once('SIGTERM',()=>stop.abort());
    try {
        do {
            const start=Date.now(), status=await runner.tick();
            if (status.state!=='idle' || process.argv.includes('--once')) console.log(JSON.stringify(status));
            if (process.argv.includes('--once')) break;
            await sleep(Math.max(1000,MINUTE-(Date.now()-start)),undefined,{signal:stop.signal}).catch(e=>{if(e.name!=='AbortError')throw e;});
        } while (!stop.signal.aborted);
    } finally {runner.close();}
}
if (require.main===module) runCli().catch(e=>{console.error(String(e.message||e));process.exitCode=1;});
module.exports={createRunner,bundleToJob,readFeed};
