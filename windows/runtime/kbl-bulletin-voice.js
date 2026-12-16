'use strict';
// One uninterrupted utterance for a bulletin. This module never publishes or reads POS.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFile} = require('node:child_process');
const captions = require('./kbl-bulletin-captions');
const VOICE = 'vi-VN-HoaiMyNeural';
const VIENEU_PYTHON = process.env.KBL_VIENEU_PYTHON || 'D:\\KBL\\VoiceClone\\.venv\\Scripts\\python.exe';
const VIENEU_SCRIPT = path.join(__dirname, 'kbl-vieneu-synth.py');
const VOICE_CLONE_DIR = process.env.KBL_VOICE_CLONE_DIR || 'D:\\KBL\\VoiceClone';
const CUSTOM_VOICE_NAMES = ['giong-chu-tiem.wav', 'giong-chu-tiem.mp3', 'giong-chu-tiem.m4a', 'giong-chu-tiem.ogg', 'giong-chu-tiem.flac'];
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const runtimeDir = config => path.resolve(config.ttsRuntimeDir || process.env.KBL_TTS_RUNTIME_DIR || path.join(__dirname, '.kbl-render-runtime'));

function findCustomVoice() {
  const override = String(process.env.KBL_VOICE_CLONE_FILE || '').trim();
  if (override && fs.existsSync(override)) return override;
  for (const name of CUSTOM_VOICE_NAMES) {
    const p = path.join(VOICE_CLONE_DIR, name);
    try { if (fs.existsSync(p) && fs.statSync(p).size > 4096) return p; } catch {}
  }
  return null;
}
function vieneuReady() {
  if (process.env.KBL_DISABLE_VIENEU === '1') return false;
  return fs.existsSync(VIENEU_PYTHON) && fs.existsSync(VIENEU_SCRIPT);
}
function voiceSignature() {
  if (!vieneuReady()) return 'edge:' + VOICE;
  const custom = findCustomVoice();
  if (custom) {
    try { const st = fs.statSync(custom); return 'vieneu:clone:' + path.basename(custom) + ':' + st.size + ':' + Math.round(st.mtimeMs); } catch {}
  }
  return 'vieneu:v3-turbo-southern-v1';
}
function resolveFfmpeg(config = {}) {
  if (config.ffmpegPath) return config.ffmpegPath;
  try { return require(require.resolve('ffmpeg-static', {paths: [runtimeDir(config)]})); } catch {}
  return 'ffmpeg';
}

function validate(plan) {
  if (plan?.version !== 1 || typeof plan.text !== 'string' || !plan.text.trim() || plan.text.length > 3000) throw Error('Lời đọc bản tin không hợp lệ.');
  const rate = plan.rate ?? 1;
  if (!Number.isFinite(rate) || rate < .9 || rate > 1.12) throw Error('Tốc độ giọng đọc phải từ 0.9 đến 1.12.');
  return rate;
}
function available(config = {}) {
  if (vieneuReady()) return {ready: true, voice: VOICE, engine: 'vieneu-local', voiceSignature: voiceSignature()};
  try { require.resolve('node-edge-tts', {paths: [runtimeDir(config)]}); return {ready: true, voice: VOICE, engine: 'edge-node'}; }
  catch { return {ready: false, message: 'Chưa có thư viện giọng đọc. Chạy CAI_GIONG_BAN_TIN.cmd trong thư mục worker.'}; }
}
function run(bin, args, timeout, signal) {
  return new Promise((resolve, reject) => execFile(bin, args, {
    timeout, signal, maxBuffer: 512 * 1024, windowsHide: true,
  }, (error, stdout, stderr) => error ? reject(Error(path.basename(bin) + ': ' + String(stderr || error.message).slice(-500))) : resolve(stdout)));
}
async function duration(file, config = {}) {
  const result = JSON.parse(await run(config.ffprobePath || 'ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], 15000, config.renderSignal));
  const seconds = Number(result.format?.duration);
  if (!result.streams?.some(stream => stream.codec_type === 'audio') || !Number.isFinite(seconds) || seconds <= 0 || seconds > 149) throw Error('Audio bản tin trống hoặc quá 149 giây.');
  return seconds;
}
async function synth(plan, dir, config = {}) {
  const rate = validate(plan), status = available(config);
  if (!status.ready) throw Error(status.message);
  fs.mkdirSync(dir, {recursive: true});
  const file = path.join(dir, 'speech.mp3');
  const kind = ['gold', 'news', 'product', 'guide'].includes(plan.storyboard?.kind) ? plan.storyboard.kind : 'news';
  if (vieneuReady() && config.preferEdge !== true) {
    const vSpec = path.join(dir, 'vieneu-request.json');
    fs.writeFileSync(vSpec, JSON.stringify({text: plan.text, rate, kind, ffmpeg: resolveFfmpeg(config)}), {mode: 0o600});
    try {
      const stdout = await run(VIENEU_PYTHON, [VIENEU_SCRIPT, vSpec, file], 180000, config.renderSignal);
      let meta = {};
      try { const lines = String(stdout || '').trim().split(/\r?\n/); meta = JSON.parse(lines[lines.length - 1] || '{}'); } catch {}
      const sec = await duration(file, config);
      if (fs.existsSync(file + '.json') && sec > 0) {
        return {file, duration: sec, engine: 'vieneu-local', voiceProfile: meta.voiceProfile || 'vieneu:Thùy Dung'};
      }
    } catch (err) {
      if (config.renderSignal?.aborted) throw err;
      try { fs.rmSync(file, {force: true}); fs.rmSync(file + '.json', {force: true}); } catch {}
      // Seamless automatic fallback to Edge TTS if local VieNeu encounters an issue
      try { require.resolve('node-edge-tts', {paths: [runtimeDir(config)]}); }
      catch { throw err; }
    }
  }
  const spec = path.join(dir, 'speech-request.json');
  fs.writeFileSync(spec, JSON.stringify({text: plan.text, rate, runtimeDir: runtimeDir(config), newsWordBoundaries: config.newsWordBoundaries === true}), {mode: 0o600});
  await run(process.execPath, [__filename, '--edge', spec, file], 90000, config.renderSignal);
  return {file, duration: await duration(file, config), engine: 'edge-node', voiceProfile: VOICE};
}
async function prepare(plan, dir, config = {}, synthImpl = synth) {
  const rate = validate(plan), kind = ['gold', 'news', 'product', 'guide'].includes(plan.storyboard?.kind) ? plan.storyboard.kind : 'news';
  const activeSig = synthImpl === synth && config.preferEdge !== true ? voiceSignature() : ('edge:' + VOICE);
  const key = hash(JSON.stringify([plan.text, VOICE, activeSig, rate, config.newsWordBoundaries ? 'news-word-boundaries-v2' : 'continuous-v1']));
  const cache = path.join(config.voiceCacheDir||runtimeDir(config), kind + '-voice-cache'), file = path.join(cache, key + '.mp3'), meta = file + '.meta.json';
  const validEngine = e => e === 'edge-node' || e === 'vieneu-local';
  let audio;
  try {
    const receipt = JSON.parse(fs.readFileSync(meta, 'utf8')), bytes = fs.readFileSync(file);
    if (receipt.key !== key || receipt.voice !== VOICE || !validEngine(receipt.engine) || bytes.length > 4 * 1024 * 1024 || hash(bytes) !== receipt.sha256 || Date.now() - receipt.at > 14 * 86400000) throw Error('Cache giọng đã cũ.');
    audio = {file, duration: await duration(file, config), engine: receipt.engine, voiceProfile: receipt.voiceProfile || VOICE};
  } catch {}
  if (!audio) {
    try {
      audio = await synthImpl(plan, dir, config);
      if (!validEngine(audio.engine) || !Number.isFinite(audio.duration) || audio.duration <= 0 || audio.duration > 149) throw Error('Giọng chưa đạt QA.');
    } catch (error) {
      if (config.renderSignal?.aborted) throw error;
      const permanent=/CAPTION_BOUNDARY_INVALID|is not a function|Cannot find module|MODULE_NOT_FOUND|TypeError|ReferenceError/i.test(String(error.message));
      const wait = Error((permanent?'VOICE_CODE_ERROR':kind.toUpperCase() + '_VOICE_WAIT') + ': ' + error.message);
      wait.retryable = !permanent; throw wait;
    }
    try {
      const bytes = fs.readFileSync(audio.file);
      if (bytes.length > 4 * 1024 * 1024) throw Error('Audio quá lớn.');
      fs.mkdirSync(cache, {recursive: true});
      const tmp = file + '.tmp-' + process.pid;
      fs.writeFileSync(tmp, bytes); fs.renameSync(tmp, file);
      try {
        const markers = fs.readFileSync(audio.file + '.json');
        if (markers.length > 300000) throw Error('Mốc chữ quá lớn.');
        fs.writeFileSync(file + '.json', markers);
      } catch { fs.rmSync(file + '.json', {force: true}); }
      fs.writeFileSync(meta, JSON.stringify({key, voice: VOICE, engine: audio.engine, voiceProfile: audio.voiceProfile || VOICE, sha256: hash(bytes), at: Date.now()}));
      const entries = fs.readdirSync(cache).filter(name => /^[a-f0-9]{64}\.mp3\.meta\.json$/.test(name))
        .map(name => ({name, at: fs.statSync(path.join(cache, name)).mtimeMs})).sort((a, b) => b.at - a.at);
      for (const entry of entries.slice(64)) for (const suffix of ['', '.json', '.meta.json']) fs.rmSync(path.join(cache, entry.name.replace(/\.meta\.json$/, '') + suffix), {force: true});
    } catch {} // A cache write failure must not discard valid speech.
  }
  let timings = captions.read(audio.file, plan.text, audio.duration), timingMode = 'word-boundaries';
  if (!timings.length) { if(config.requireBoundaryTimings)throw Error('VOICE_WAIT: Chưa có mốc phụ đề khớp giọng đọc từ dịch vụ.');timings = captions.estimate(plan.text, 0, audio.duration); timingMode = 'estimated-continuous'; }
  return {...audio, timings, timingMode, voiceProfile: audio.voiceProfile || VOICE, narrationHash: hash(JSON.stringify(plan)), duration: Math.max(8, Math.ceil(audio.duration + .7))};
}
async function child(specPath, file) {
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  validate({version: 1, text: spec.text, rate: spec.rate});
  if(spec.newsWordBoundaries&&typeof captions.fromBoundaries!=='function')throw Error('VOICE_CODE_ERROR: Thiếu hàm đồng bộ phụ đề; không gọi dịch vụ giọng đọc.');
  const {EdgeTTS} = require(require.resolve('node-edge-tts', {paths: [spec.runtimeDir]}));
  let lastError;
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt > 0) await new Promise(r => setTimeout(r, attempt * 2500 + Math.floor(Math.random() * 1200)));
    try {
      const tts = new EdgeTTS({voice: VOICE, lang: 'vi-VN', rate: Math.round((spec.rate - 1) * 100) + '%',
        saveSubtitles: true, outputFormat: 'audio-24khz-96kbitrate-mono-mp3', timeout: 45000,
        proxy: process.env.KBL_TTS_PROXY || process.env.HTTPS_PROXY || process.env.https_proxy});
      if(spec.newsWordBoundaries){
        const audio=[],boundaries=[];let bytes=0;
        for await(const chunk of tts.streamAudio(spec.text)){
          if(Buffer.isBuffer(chunk)){bytes+=chunk.length;if(bytes>3*1024*1024)throw Error('Audio tin quá lớn.');audio.push(chunk);}
          else if(chunk&&typeof chunk==='object')boundaries.push(chunk);
        }
        if(!bytes)throw Error('Không có audio tin.');
        const aligned=captions.fromBoundaries(boundaries,spec.text);
        fs.writeFileSync(file,Buffer.concat(audio));fs.writeFileSync(file+'.json',JSON.stringify(aligned));
        return;
      }
      await tts.ttsPromise(spec.text, file);
      if (fs.existsSync(file) && fs.statSync(file).size > 256) return;
    } catch (err) {
      lastError = err;
      if(/CAPTION_BOUNDARY_INVALID|is not a function|Cannot find module|MODULE_NOT_FOUND|TypeError|ReferenceError/i.test(String(err.message)))break;
    }
  }
  throw lastError || Error('Không tạo được audio Edge TTS.');
}
if (require.main === module) {
  if (process.argv[2] !== '--edge') { console.error('Chỉ chạy bộ đọc từ worker hoặc file kiểm tra.'); process.exitCode = 1; }
  else child(process.argv[3], process.argv[4]).then(() => process.exit(0), error => {
    console.error('Edge TTS chưa tạo được giọng Hoài My: ' + String(error.message || error).replace(/https?:\/\/\S+/g, '[endpoint]').slice(0, 350)); process.exit(1);
  });
}
module.exports = {available, prepare, synth, duration, validate, runtimeDir, voiceSignature, vieneuReady, findCustomVoice, VOICE};
