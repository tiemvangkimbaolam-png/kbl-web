'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {piperVoice}=require('./piper.cjs');
const {renderStaged}=require('./staged.cjs');

async function main() {
    const [input,configFile,output]=process.argv.slice(2);
    if (!input || !configFile || !output) throw Error('Dùng node windows/news/preview.cjs <preview.json> <news.config.json> <output-dir>');
    const {write,manifest}=JSON.parse(fs.readFileSync(input,'utf8'));
    const config=JSON.parse(fs.readFileSync(configFile,'utf8'));
    if (manifest?.preview!==true || manifest.fixture) throw Error('Lệnh này chỉ nhận bản xem thử có dữ liệu thật.');
    const result=await renderStaged({root:path.resolve(output),manifest,write,ffmpeg:config.ffmpeg,ffprobe:config.ffprobe,...piperVoice(config.voice)});
    console.log(JSON.stringify(result));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
