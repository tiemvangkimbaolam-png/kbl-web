'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const BGM_VERSION = 'kbl-bgm-v1';
const USER_BGM_DIR = process.env.KBL_BGM_DIR || 'D:\\KBL\\RealBroll\\nhac-nen';
const BUILTIN_BGM_DIR = path.join(__dirname, 'card-assets', 'bgm');
const AUDIO_EXT = new Set(['.mp3', '.m4a', '.wav', '.ogg', '.aac']);

function listUserTracks() {
  try {
    if (!fs.existsSync(USER_BGM_DIR)) return [];
    return fs.readdirSync(USER_BGM_DIR)
      .map(name => path.join(USER_BGM_DIR, name))
      .filter(file => {
        try {
          if (!AUDIO_EXT.has(path.extname(file).toLowerCase())) return false;
          const st = fs.statSync(file);
          return st.isFile() && st.size >= 16 * 1024 && st.size <= 40 * 1024 * 1024;
        } catch { return false; }
      })
      .sort();
  } catch { return []; }
}

function pickTrack(kind = 'gold', seed = '') {
  if (process.env.KBL_DISABLE_BGM === '1') return null;
  const user = listUserTracks();
  if (user.length) {
    const idx = parseInt(crypto.createHash('sha256').update(String(seed) + ':' + kind).digest('hex').slice(0, 8), 16) % user.length;
    return { file: user[idx], source: 'user' };
  }
  const byKind = kind === 'news' || kind === 'outlook'
    ? 'news-pulse.mp3'
    : kind === 'guide'
      ? 'warm-guide.mp3'
      : 'luxury-gold.mp3';
  const builtin = path.join(BUILTIN_BGM_DIR, byKind);
  if (fs.existsSync(builtin)) return { file: builtin, source: 'builtin' };
  return null;
}

function bgmSignature(kind = 'gold') {
  if (process.env.KBL_DISABLE_BGM === '1') return 'bgm-off';
  const user = listUserTracks();
  const base = user.length
    ? user.map(f => { const st = fs.statSync(f); return path.basename(f) + ':' + st.size + ':' + Math.round(st.mtimeMs); })
    : [kind, fs.existsSync(BUILTIN_BGM_DIR) ? fs.readdirSync(BUILTIN_BGM_DIR).sort().join(',') : 'none'];
  return crypto.createHash('sha256').update(BGM_VERSION + ':' + JSON.stringify(base)).digest('hex').slice(0, 16);
}

async function mixAudio({ dir, ffmpeg, run, voiceFile = 'voice.mp3', kind = 'gold', duration, seed = '', outFile = 'voice-bgm.mp3' }) {
  const picked = pickTrack(kind, seed);
  if (!picked || !Number.isFinite(duration) || duration <= 0) return { file: voiceFile, mixed: false, track: null };
  const fadeOutDur = Math.min(1.4, Math.max(0.4, duration * 0.1));
  const fadeOutStart = Math.max(0.2, duration - fadeOutDur).toFixed(3);
  const bgmGain = kind === 'news' || kind === 'outlook' ? '0.13' : '0.15';
  const filter = [
    `[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.06,apad[v]`,
    `[1:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${bgmGain},afade=t=in:st=0:d=0.7,afade=t=out:st=${fadeOutStart}:d=${fadeOutDur.toFixed(3)}[m]`,
    `[v][m]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]`
  ].join(';');
  try {
    await run(ffmpeg, [
      '-y', '-nostdin',
      '-i', voiceFile,
      '-stream_loop', '-1', '-i', picked.file,
      '-filter_complex', filter,
      '-map', '[aout]',
      '-t', duration.toFixed(3),
      '-c:a', 'libmp3lame', '-b:a', '128k',
      outFile
    ], dir, 5);
    const full = path.join(dir, outFile);
    if (fs.existsSync(full) && fs.statSync(full).size > 2048) {
      return { file: outFile, mixed: true, track: path.basename(picked.file), source: picked.source };
    }
  } catch {}
  return { file: voiceFile, mixed: false, track: null };
}

module.exports = { BGM_VERSION, USER_BGM_DIR, BUILTIN_BGM_DIR, listUserTracks, pickTrack, bgmSignature, mixAudio };
