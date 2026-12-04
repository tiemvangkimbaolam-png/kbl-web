'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const voice=require('../runtime/kbl-bulletin-voice.js');
const captions=require('../runtime/kbl-bulletin-captions.js');
const motion=require('../news-motion-data.cjs');
const {run,srt}=require('../render.cjs');
const {digest}=require('./core.cjs');
const {atomic}=require('./media.cjs');

function ffvalidate(file,ffprobe,duration) {
    const result=spawnSync(ffprobe,['-v','error','-show_format','-show_streams','-of','json',file],{encoding:'utf8',timeout:15_000,windowsHide:true});
    if (result.status!==0) throw Error('FFprobe chưa xác nhận file video.');
    const meta=JSON.parse(result.stdout), v=meta.streams.find(s=>s.codec_type==='video');
    if (v?.width!==1080||v.height!==1920||v.codec_name!=='h264'||v.pix_fmt!=='yuv420p'||
        !meta.streams.some(s=>s.codec_type==='audio'&&s.codec_name==='aac')||
        Math.abs(Number(meta.format.duration)-duration)>.45 || Number(meta.format.size)>20*1024*1024) throw Error('Video thiếu H.264/yuv420p, AAC, kích thước hoặc thời lượng chuẩn.');
    return {width:v.width,height:v.height,duration:Number(meta.format.duration),bytes:Number(meta.format.size),
        codecs:['h264','yuv420p','aac']};
}
async function renderStaged({root,mediaRoot,manifest,write,ffmpeg='ffmpeg',ffprobe='ffprobe',ttsRuntimeDir,allowFixture=false,prepare=voice.prepare,voiceId=voice.VOICE}) {
    const hash=motion.checkMedia(manifest,write,manifest.editionAt,mediaRoot,allowFixture);
    const rate=captions.pace(write.script), inputHash=digest([hash,write,motion.signature(),voiceId,rate]);
    const dir=path.join(root,inputHash), video=path.join(dir,'video.mp4'), receipt=path.join(dir,'local-media.json');
    fs.mkdirSync(dir,{recursive:true,mode:0o700});
    if (fs.existsSync(video)) {
        let prior;
        try { prior=JSON.parse(fs.readFileSync(receipt,'utf8')); } catch {}
        if (prior?.inputHash!==inputHash||prior.videoHash!==digest(fs.readFileSync(video))) throw Error('Giữ video cache vì biên bản dựng local thiếu hoặc sai hash.');
        return {...prior,video};
    }
    const speech=await prepare({version:1,text:write.script,rate,animatedText:true},path.join(dir,'speech'),
        {ttsRuntimeDir,voiceCacheDir:path.join(root,'voice-cache'),ffprobePath:ffprobe,ffmpeg,requireBoundaryTimings:true});
    if (speech.timingMode!=='word-boundaries') throw Error('Chưa có mốc chữ thật từ dịch vụ giọng.');
    fs.copyFileSync(speech.file,path.join(dir,'voice.mp3'));
    fs.writeFileSync(path.join(dir,'captions.srt'),srt(speech.timings),'utf8');
    fs.writeFileSync(path.join(dir,'captions.ass'),captions.ass(speech.timings,speech.duration,false)
        .replace(/^Style: News,.*$/m,motion.CAPTION_STYLE),'utf8');
    const {building}=await motion.render({dir,ffmpeg,run,write,media:manifest,mediaRoot,timings:speech.timings,
        duration:speech.duration,at:manifest.editionAt,allowFixture});
    const verified=ffvalidate(building,ffprobe,speech.duration);
    const result={...verified,inputHash,mediaHash:hash,videoHash:digest(fs.readFileSync(building)),
        audioHash:digest(fs.readFileSync(path.join(dir,'voice.mp3'))),captionsHash:digest(fs.readFileSync(path.join(dir,'captions.srt'))),
        voice:speech.voiceProfile,timingMode:speech.timingMode,timings:speech.timings.length};
    fs.renameSync(building,video);
    atomic(receipt,JSON.stringify(result));
    return {...result,video};
}
module.exports={renderStaged,ffvalidate};
