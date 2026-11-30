'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {digest}=require('./core.cjs');
const {run}=require('../render.cjs');

function piperVoice(config) {
    if (config?.engine!=='piper'||!path.isAbsolute(config.model||'')||!fs.statSync(config.model).isFile()) throw Error('Thiếu model Piper local.');
    const model=config.model, helper=path.join(__dirname,'piper-words.py');
    const voiceId='piper-'+digest([model, digest(fs.readFileSync(model)),digest(fs.readFileSync(model+'.json')),digest(fs.readFileSync(helper))]);
    async function prepare(plan,dir,options) {
        fs.mkdirSync(dir,{recursive:true,mode:0o700});
        const spec=path.join(dir,'request.json'), raw=path.join(dir,'voice.wav'), meta=path.join(dir,'timings.json'), out=path.join(dir,'speech.mp3');
        fs.writeFileSync(spec,JSON.stringify({text:plan.text,rate:plan.rate}),{mode:0o600});
        try {
            await promisify(execFile)(config.python||'python', [helper,model,spec,raw,meta],{timeout:150_000,windowsHide:true,maxBuffer:200_000});
        } catch { throw Error('Piper local chưa tạo được lời đọc có mốc chữ.'); }
        const {timings,duration}=JSON.parse(fs.readFileSync(meta,'utf8'));
        if (!Array.isArray(timings)||!timings.length||timings.map(w=>w.text).join(' ')!==plan.text||
            !Number.isFinite(duration)||duration<8||duration>149) throw Error('Mốc chữ Piper hoặc thời lượng chưa hợp lệ.');
        await run(options.ffmpeg||'ffmpeg',['-y','-nostdin','-i','voice.wav','-filter:a','loudnorm=I=-17:TP=-2:LRA=8','-b:a','96k','speech.mp3'],dir,2);
        return {file:out,timingMode:'word-boundaries',timings,duration:Math.max(10,Math.ceil(duration+.65)),voiceProfile:'Piper local · '+path.basename(model)};
    }
    return {voiceId,prepare};
}
module.exports={piperVoice};
