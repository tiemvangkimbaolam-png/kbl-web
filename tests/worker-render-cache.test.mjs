import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cp from 'node:child_process';
import crypto from 'node:crypto';
const require = createRequire(import.meta.url), voice = require('../windows/runtime/kbl-bulletin-voice.js'), renderer = require('../windows/render.cjs');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
test('actual FFmpeg fixture render validates portrait/audio, reuses matching cache and retains changed-input originals', { timeout: 180000 }, async t => {
    if (cp.spawnSync('ffmpeg', ['-version']).status !== 0 || cp.spawnSync('ffprobe', ['-version']).status !== 0) return t.skip('FFmpeg fixture tools unavailable');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kbl-render-cache-'));
    const run = args => { const r = cp.spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { encoding: 'utf8', timeout: 20000 }); assert.equal(r.status, 0, r.stderr); };
    const originalAvailable = voice.available, originalPrepare = voice.prepare;
    try {
        const scenes = [];
        for (const color of ['red', 'blue']) { const file = path.join(dir, color + '.png'); run(['-f', 'lavfi', '-i', `color=c=${color}:s=64x64`, '-frames:v', '1', '-threads', '1', file]); const bytes = fs.readFileSync(file); scenes.push({ bytes, id: hash(bytes) }); }
        const audio = path.join(dir, 'fixture-synthetic.mp3');
        run(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=11', '-c:a', 'libmp3lame', audio]);
        // Synthetic speech fixture only. This verifies the real FFmpeg path,
        // never availability or quality of the live Hoai My TTS service.
        voice.available = () => ({ ready: true });
        voice.prepare = async plan => ({ file: audio, duration: 12, timingMode: 'word-boundaries', voiceProfile: 'synthetic-fixture-only', timings: plan.text.split(' ').map((text, i) => ({ text, start: i, end: i + 0.8 })) });
        const uploads = [], stored = new Map();
        const bridge = { async request(route, method, bytes, headers) {
            if (method === 'GET') { const id = route.split('/assets/')[1].split('?')[0], scene=scenes.find(s=>s.id===id);if(scene)return {bytes:scene.bytes,mime:'image/png'};if(stored.has(id))return stored.get(id);throw Object.assign(Error('fixture missing asset'),{status:404}); }
            const assetId=hash(bytes);stored.set(assetId,{bytes:Buffer.from(bytes),mime:headers['Content-Type']});uploads.push({ route, bytes: Buffer.from(bytes) }); return { assetId };
        } };
        const job = { id: 'render-fixture', storyId: 'fixture-story', context: { outputs: { image: { rows: scenes.map(s => ({ assetId: s.id, caption: 'Fixture only' })) }, write: { script: 'Fixture narration one with timed words' } } } };
        const render = () => renderer.render({ job, lease: 'fixture-only', bridge, config: { ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', renderer: 'ffmpeg' }, workDir: path.join(dir, 'work') });
        const first = await render();
        assert.equal(first.width, 1080); assert.equal(first.height, 1920);
        const folders = fs.readdirSync(path.join(dir, 'work', job.storyId)); assert.equal(folders.length, 1);
        const original = path.join(dir, 'work', job.storyId, folders[0], 'video.mp4'), originalTime = fs.statSync(original).mtimeMs, originalHash = hash(fs.readFileSync(original));
        const uploadsAfterFirst=uploads.length;const repeat = await render(); assert.equal(uploads.length,uploadsAfterFirst,'cache retry reuses server bytes without uploading');assert.equal(repeat.videoId, first.videoId); assert.equal(fs.statSync(original).mtimeMs, originalTime);
        job.context.outputs.write.script = 'Fixture revised narration with different words';
        await render(); assert.equal(fs.readdirSync(path.join(dir, 'work', job.storyId)).length, 2);
        assert.equal(hash(fs.readFileSync(original)), originalHash);
        job.context.outputs.write.script = 'Fixture narration one with timed words'; fs.appendFileSync(original, Buffer.from('fixture corruption'));
        await assert.rejects(render(), /cache.*hash/);
        assert.ok(fs.existsSync(original)); assert.equal(new Set(uploads.map(x=>hash(x.bytes))).size,uploads.length,'identical stored assets are never uploaded twice');assert(uploads.filter(x=>x.route.includes('purpose=social-card')).length>=2);assert.equal(first.posterIds.length,2);
        const third = path.join(dir, 'green.png'); run(['-f', 'lavfi', '-i', 'color=c=green:s=64x64', '-frames:v', '1', '-threads', '1', third]);
        const thirdBytes = fs.readFileSync(third); scenes.push({bytes:thirdBytes,id:hash(thirdBytes)});
        job.storyId = 'product-three-scene-fixture';
        job.context.story = {kind:'product',editionAt:Date.parse('2026-10-28T01:00:00Z'),productSnapshots:scenes.map((s,i)=>({sku:'FIXTURE-'+i,name:'Mẫu kiểm thử '+i,purity:'610',weight:1,price:1234500+i,imageIds:[s.id]}))};
        job.context.company = {name:'KIM BẢO LÂM',address:'Địa chỉ kiểm thử',phone:'0900000000'};
        job.context.outputs.image.rows = scenes.map(s=>({assetId:s.id,caption:'Fixture only'}));
        const productVideo = await render();
        assert.equal(productVideo.posterIds.length,3); assert.equal(new Set(productVideo.posterIds).size,3);
        assert.equal(productVideo.width,1080); assert.equal(productVideo.height,1920);
        assert.equal(new Set(uploads.map(x=>hash(x.bytes))).size,uploads.length);
        job.storyId='product-one-scene-fixture';
        job.context.story={...job.context.story,productBatchPolicy:'available-1-to-3-v1',productSnapshots:job.context.story.productSnapshots.slice(0,1)};
        job.context.outputs.image.rows=job.context.outputs.image.rows.slice(0,1);
        const single=await render();assert.equal(single.posterIds.length,1);assert.equal(single.width,1080);assert.equal(single.height,1920);
        const singleFolder=fs.readdirSync(path.join(dir,'work',job.storyId))[0];
        const singleFile=path.join(dir,'work',job.storyId,singleFolder,'video.mp4');
        const probe=JSON.parse(cp.spawnSync('ffprobe',['-v','quiet','-print_format','json','-show_streams',singleFile],{encoding:'utf8'}).stdout);
        assert(probe.streams.some(s=>s.codec_name==='h264'&&s.width===1080&&s.height===1920));assert(probe.streams.some(s=>s.codec_name==='aac'));
        const originalProduct=job.context.story.productSnapshots[0].imageIds[0];job.context.story.productSnapshots[0].imageIds[0]='e'.repeat(64);
        await assert.rejects(render(),/đúng SKU\/ảnh/);job.context.story.productSnapshots[0].imageIds[0]=originalProduct;
    } finally { voice.available = originalAvailable; voice.prepare = originalPrepare; fs.rmSync(dir, { recursive: true, force: true }); }
});
