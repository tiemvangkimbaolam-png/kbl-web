'use strict';
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');

const BROLL_VERSION = 'kbl-broll-v1';
const BROLL_ROOT = process.env.KBL_BROLL_DIR || 'D:\\KBL\\RealBroll';
const VIDEO_EXT = new Set(['.mp4', '.mov', '.mkv', '.webm', '.m4v']);

const FOLDER_MAP = {
  gold: ['vang-gia', 'chung'],
  product: ['san-pham', 'chung'],
  guide: ['cam-nang', 'chung'],
  news: ['vang-gia', 'chung'],
  outlook: ['vang-gia', 'chung']
};

function listClips(kind = 'gold') {
  if (process.env.KBL_DISABLE_BROLL === '1') return [];
  const folders = FOLDER_MAP[kind] || ['chung'];
  const seen = new Set();
  const clips = [];
  for (const sub of folders) {
    const dir = path.join(BROLL_ROOT, sub);
    if (!fs.existsSync(dir)) continue;
    let names = [];
    try { names = fs.readdirSync(dir).sort(); } catch { continue; }
    for (const name of names) {
      const full = path.join(dir, name);
      if (seen.has(full)) continue;
      if (!VIDEO_EXT.has(path.extname(name).toLowerCase())) continue;
      try {
        const st = fs.statSync(full);
        if (st.isFile() && st.size >= 20 * 1024 && st.size <= 400 * 1024 * 1024) {
          seen.add(full);
          clips.push({ file: full, size: st.size, mtimeMs: Math.round(st.mtimeMs) });
        }
      } catch {}
    }
  }
  return clips;
}

function brollSignature(kind = 'gold') {
  const clips = listClips(kind);
  if (!clips.length) return 'no-broll';
  return crypto.createHash('sha256')
    .update(BROLL_VERSION + ':' + JSON.stringify(clips.map(c => [path.basename(c.file), c.size, c.mtimeMs])))
    .digest('hex').slice(0, 16);
}

function probeClip(ffprobe, file) {
  try {
    const r = cp.spawnSync(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file], {
      encoding: 'utf8', windowsHide: true, timeout: 8000, shell: false
    });
    if (r.status !== 0) return null;
    const data = JSON.parse(r.stdout || '{}');
    const dur = Number(data.format?.duration);
    const v = data.streams?.[0];
    if (!v || !Number.isFinite(dur) || dur < 1.5) return null;
    return { duration: dur, width: Number(v.width) || 1080, height: Number(v.height) || 1920 };
  } catch { return null; }
}

function deterministicShuffle(list, seed) {
  return [...list]
    .map((item, idx) => ({ item, key: crypto.createHash('sha256').update(seed + ':' + idx + ':' + item.file).digest('hex') }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(x => x.item);
}

async function buildBackdrop({ dir, ffmpeg, ffprobe, run, kind = 'gold', duration, seed = '', fps = 24, scrim = 0.28, outFile = 'broll-bg.mp4' }) {
  const raw = listClips(kind);
  if (!raw.length || !Number.isFinite(duration) || duration <= 0) return null;
  const probed = [];
  for (const c of deterministicShuffle(raw, String(seed) + ':' + kind)) {
    const info = probeClip(ffprobe, c.file);
    if (info) probed.push({ ...c, ...info });
    if (probed.length >= 14) break;
  }
  if (!probed.length) return null;

  const fade = 0.25;
  const cuts = [];
  let covered = 0;
  let idx = 0;
  while (covered < duration + 0.4 && cuts.length < 24) {
    const clip = probed[idx % probed.length];
    const hashNum = parseInt(crypto.createHash('sha256').update(seed + ':cut:' + idx).digest('hex').slice(0, 8), 16);
    const targetLen = Math.min(clip.duration - 0.1, 2.9 + (hashNum % 70) / 100); // 2.9s - 3.6s dynamic cuts
    const segLen = Math.max(1.4, targetLen);
    const maxStart = Math.max(0, clip.duration - segLen - 0.05);
    const startSec = maxStart > 0.2 ? ((hashNum % 1000) / 1000) * maxStart : 0;
    cuts.push({ file: clip.file, startSec, segLen });
    covered += cuts.length === 1 ? segLen : Math.max(0.5, segLen - fade);
    idx++;
  }

  const ffArgs = ['-y', '-nostdin', '-filter_complex_threads', '1'];
  const filters = [];
  const scrimAlpha = Math.max(0, Math.min(0.65, Number(scrim) || 0)).toFixed(2);
  cuts.forEach((cut, i) => {
    ffArgs.push('-ss', cut.startSec.toFixed(3), '-t', cut.segLen.toFixed(3), '-i', cut.file);
    const scrimFilter = Number(scrimAlpha) > 0 ? `,drawbox=x=0:y=0:w=iw:h=ih:color=black@${scrimAlpha}:t=fill` : '';
    filters.push(`[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=${fps},setsar=1,eq=brightness=-0.04:contrast=1.05:saturation=1.07${scrimFilter},format=yuv420p[b${i}]`);
  });

  let prev = 'b0';
  let offset = cuts[0].segLen - fade;
  for (let i = 1; i < cuts.length; i++) {
    const next = 'bx' + i;
    filters.push(`[${prev}][b${i}]xfade=transition=fade:duration=${fade}:offset=${Math.max(0.1, offset).toFixed(3)}[${next}]`);
    prev = next;
    offset += cuts[i].segLen - fade;
  }

  try {
    await run(ffmpeg, [
      ...ffArgs,
      '-filter_complex', filters.join(';'),
      '-map', `[${prev}]`,
      '-an',
      '-t', duration.toFixed(3),
      '-r', String(fps),
      '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast', '-crf', '22',
      '-pix_fmt', 'yuv420p',
      outFile
    ], dir, 15);
    const full = path.join(dir, outFile);
    if (fs.existsSync(full) && fs.statSync(full).size > 8192) {
      return { file: outFile, clipCount: cuts.length, uniqueClips: probed.length };
    }
  } catch {}
  return null;
}

module.exports = { BROLL_VERSION, BROLL_ROOT, listClips, brollSignature, buildBackdrop };
