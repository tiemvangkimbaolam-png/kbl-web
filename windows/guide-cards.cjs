'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const qr = require('./qr.bundle.cjs');

const GUIDE_THEME_VERSION = 3;

const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fileUrl = p => 'file:///' + p.replace(/\\/g, '/');

function findLogo() {
  const candidates = [
    'D:/KBL/POS/KimBaoLam_POS_TichHop_20260818/kbl-pos-logo.png',
    'D:/KBL/kbl-web/public/kbl-logo.png',
    path.join(__dirname, 'EXTENSION/icon128.png')
  ];
  return candidates.find(p => fs.existsSync(p)) || null;
}

async function fetchGuideProductPhotos({ story, jobId, lease, bridge, dir }) {
  const products = Array.isArray(story?.guideProducts) ? story.guideProducts.slice(0, 3) : [];
  const out = [];
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const assetId = p?.imageIds?.[0];
    if (!assetId || !/^[a-f0-9]{64}$/.test(assetId)) { out.push(null); continue; }
    const target = path.join(dir, `guide-prod-${i}.jpg`);
    if (!fs.existsSync(target)) {
      try {
        const res = await bridge.request('/api/worker/assets/' + assetId + '?jobId=' + encodeURIComponent(jobId), 'GET', undefined, { 'x-kbl-job-lease': lease, _binary: true });
        if (crypto.createHash('sha256').update(res.bytes).digest('hex') === assetId) {
          fs.writeFileSync(target, res.bytes);
        }
      } catch {}
    }
    out.push(fs.existsSync(target) ? { ...p, file: target } : null);
  }
  return out;
}

function buildSceneHtml({ spec, sceneIndex, products, qrPath, logoPath, transparent = false }) {
  const scene = spec.scenes[sceneIndex];
  const fontReg = fileUrl(path.join(__dirname, 'card-assets/BeVietnamPro-Regular.ttf'));
  const fontBold = fileUrl(path.join(__dirname, 'card-assets/BeVietnamPro-Bold.ttf'));
  const qrUrl = fileUrl(qrPath);
  const logoHtml = logoPath ? `<img src="${fileUrl(logoPath)}" class="brand-logo" alt="KBL" />` : `<div class="brand-logo-fallback">KBL</div>`;
  const dots = [0, 1, 2, 3].map(i => `<span class="step-dot ${i === sceneIndex ? 'active' : i < sceneIndex ? 'done' : ''}"></span>`).join('');

  const p0 = products[0], p1 = products[1] || products[0], p2 = products[2] || products[0];
  let stageHtml = '';

  if (sceneIndex === 0) {
    const chips = (scene.chips || []).slice(0, 4).map(([num, sub], idx) => `
      <div class="chip ${idx < 2 ? 'gold-hi' : 'gold-mid'}">
        <span class="num">${escHtml(num)}</span>
        <span class="sub">${escHtml(sub)}</span>
      </div>`).join('');
    const photoBlock = p0?.file
      ? `<div class="photo-frame">
           <img src="${fileUrl(p0.file)}" class="pos-crop-hero" alt="${escHtml(p0.name)}" />
           <div class="photo-tag">MẪU THẬT TẠI TIỆM · ${escHtml(p0.sku)}</div>
         </div>`
      : `<div class="photo-frame text-hero">
           <div class="text-hero-inner">
             <span class="th-kicker">TIÊU CHUẨN CƠ SỞ TCCS 01:2026/KBL</span>
             <strong>TIỆM VÀNG KIM BẢO LÂM</strong>
             <span>Vàng chuẩn tuổi · Cân đúng ly · Đổi bù minh bạch</span>
           </div>
         </div>`;
    stageHtml = `
      <div class="hero-card">
        ${photoBlock}
        <div class="purity-chips">${chips}</div>
        <div class="question-banner">
          <div class="q-icon">?</div>
          <div class="q-text">
            <div class="q-title">${escHtml(scene.heading || spec.title)}</div>
            <div class="q-desc">${escHtml(scene.sub || spec.summary)}</div>
          </div>
        </div>
      </div>`;
  } else if (sceneIndex === 1) {
    const rows = (scene.rows || []).slice(0, 3).map(([badge, title, desc], idx) => `
      <div class="callout-item">
        <div class="c-badge ${idx === 1 ? 'copper' : idx === 2 ? 'burgundy' : ''}">${escHtml(badge)}</div>
        <div class="c-body">
          <strong>${escHtml(title)}</strong>
          <span>${escHtml(desc)}</span>
        </div>
      </div>`).join('');
    const temBlock = spec.layout === 'purity-tag'
      ? `<div class="tem-mockup">
           <div class="tem-left">
             <div class="tem-brand">KIM BẢO LÂM</div>
             <div class="tem-row hl-row"><span class="tem-k">HLV:</span><span class="tem-v accent">610 (61,0%)</span></div>
             <div class="tem-row"><span class="tem-k">KL Tịnh:</span><span class="tem-v">1,680 chỉ</span></div>
             <div class="tem-row"><span class="tem-k">KL Đá:</span><span class="tem-v">0,200 chỉ</span></div>
             <div class="tem-row hl-row2"><span class="tem-k">KL Vàng:</span><span class="tem-v accent2">1,480 chỉ</span></div>
           </div>
           <div class="tem-divider"></div>
           <div class="tem-right">
             <div class="tem-sku">${escHtml(p0?.sku || 'KBL-CHUAN')}</div>
             <div class="tem-row"><span class="tem-k">KH:</span><span class="tem-v">N · C / P</span></div>
             <div class="tem-row"><span class="tem-k">Đơn vị:</span><span class="tem-v">Chỉ · Phân · Ly</span></div>
             <div class="tem-tccs">TCCS 01:2026/KBL</div>
           </div>
         </div>`
      : `<div class="summary-highlight-box">
           <div class="sh-label">KIẾN THỨC CHUẨN KIM HOÀN · KIM BẢO LÂM</div>
           <div class="sh-text">${escHtml(spec.summary)}</div>
         </div>`;
    stageHtml = `
      <div class="tag-diagram-card">
        <div class="diagram-head">${escHtml(scene.heading || 'ĐIỂM CỐT LÕI CẦN NHỚ')}</div>
        ${temBlock}
        <div class="callout-list">${rows}</div>
      </div>`;
  } else if (sceneIndex === 2) {
    const cmp = scene.compare || { leftTitle: 'ĐIỂM CẦN LƯU Ý', leftCodes: '', leftPoints: [], rightTitle: 'ÁP DỤNG THỰC TẾ', rightCodes: '', rightPoints: [] };
    const miniProd = p1?.file ? `
      <div class="mini-showcase">
        <img src="${fileUrl(p1.file)}" class="pos-crop-mini" alt="${escHtml(p1.name)}" />
        <div class="mini-info">
          <div class="mini-tag">MẪU THẬT TẠI TIỆM</div>
          <div class="mini-name">${escHtml(p1.name)} · Vàng ${escHtml(p1.purity)}</div>
          <div class="mini-sku">Mã ${escHtml(p1.sku)} · Niêm yết rõ trọng lượng &amp; tiền công</div>
        </div>
      </div>` : '';
    stageHtml = `
      <div class="compare-card">
        <div class="compare-grid">
          <div class="cmp-col col-24k">
            <div class="cmp-header">${escHtml(cmp.leftTitle)}</div>
            <div class="cmp-codes">${escHtml(cmp.leftCodes)}</div>
            <ul class="cmp-points">${(cmp.leftPoints || []).map(pt => `<li>${escHtml(pt)}</li>`).join('')}</ul>
          </div>
          <div class="cmp-col col-west">
            <div>
              <div class="cmp-header west">${escHtml(cmp.rightTitle)}</div>
              <div class="cmp-codes west">${escHtml(cmp.rightCodes)}</div>
            </div>
            ${miniProd}
            <ul class="cmp-points">${(cmp.rightPoints || []).map(pt => `<li>${escHtml(pt)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>`;
  } else {
    const checks = (scene.checklist || []).slice(0, 3).map((txt, idx) => `
      <div class="chk-row">
        <div class="chk-num">${idx + 1}</div>
        <div class="chk-text">${escHtml(txt)}</div>
      </div>`).join('');
    const sidePhoto = p2?.file ? `
      <div class="tips-photo-box">
        <img src="${fileUrl(p2.file)}" class="pos-crop-side" alt="${escHtml(p2.name)}" />
        <div class="mini-caption">${escHtml(p2.name)} · ${escHtml(p2.sku)}</div>
      </div>` : '';
    stageHtml = `
      <div class="tips-card">
        <div class="tips-top">
          ${sidePhoto}
          <div class="tips-head-box">
            <div class="tips-kicker">GHI NHỚ 3 ĐIỂM VÀNG</div>
            <div class="tips-big">${escHtml(scene.heading || 'AN TÂM MUA SẮM TẠI KIM BẢO LÂM')}</div>
            <div class="tips-cert">Niêm yết chuẩn TCCS 01:2026/KBL</div>
          </div>
        </div>
        <div class="checklist">${checks}</div>
      </div>`;
  }

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: 'BVP'; src: url('${fontReg}') format('truetype'); font-weight: 400; }
  @font-face { font-family: 'BVP'; src: url('${fontBold}') format('truetype'); font-weight: 700; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px; height: 1920px; overflow: hidden;
    font-family: 'BVP', Arial, sans-serif;
    background: ${transparent ? 'transparent' : 'radial-gradient(circle at 50% 14%, #fbf3e4 0%, #f1dfc1 52%, #e4ca9f 100%)'};
    color: #3a1d12;
  }
  ${transparent ? `.header, .footer { background: rgba(255, 253, 248, 0.89) !important; } .stage { background: rgba(255, 254, 250, 0.89) !important; } .subtitle-stage { background: rgba(68, 16, 26, 0.90) !important; } .gold-border { border-color: rgba(246, 216, 142, 0.55) !important; }` : ''}
  .canvas { position: relative; width: 1080px; height: 1920px; padding: 44px 52px; }
  .gold-border { position: absolute; inset: 20px; border: 2px solid rgba(168, 110, 48, 0.36); border-radius: 36px; pointer-events: none; }
  .header { display: flex; align-items: center; gap: 22px; height: 196px; padding: 18px 26px; background: linear-gradient(135deg, #fffdf9 0%, #fcf4e5 100%); border-radius: 26px; border: 2px solid #cfa04c; box-shadow: 0 14px 32px rgba(92, 42, 18, 0.12); }
  .brand-logo { width: 118px; height: 118px; object-fit: contain; flex-shrink: 0; background: #fff; border-radius: 20px; padding: 6px; border: 1.5px solid #e5cda0; }
  .brand-logo-fallback { width: 118px; height: 118px; border-radius: 20px; background: #5a1622; color: #fce3a4; font-size: 36px; font-weight: 700; display: grid; place-items: center; flex-shrink: 0; }
  .header-copy { flex: 1; min-width: 0; }
  .eyebrow-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .eyebrow { font-size: 19px; font-weight: 700; letter-spacing: 1.2px; color: #8f3d20; }
  .step-dots { display: flex; gap: 8px; }
  .step-dot { width: 12px; height: 12px; border-radius: 999px; background: #e0c8a4; }
  .step-dot.done { background: #c58d38; }
  .step-dot.active { width: 32px; background: #7a1f28; }
  .main-title { font-size: 36px; font-weight: 700; line-height: 1.2; color: #4a151d; }
  .sub-badge { margin-top: 8px; display: inline-block; font-size: 19px; font-weight: 700; color: #7a2419; background: #f7e6c4; border: 1px solid #e0be82; padding: 4px 14px; border-radius: 999px; }
  .stage { margin-top: 24px; height: 940px; border-radius: 30px; background: linear-gradient(180deg, #fffefb 0%, #fcf5ea 100%); border: 2px solid #cfa04c; box-shadow: 0 18px 40px rgba(92, 42, 18, 0.14); padding: 28px 32px; color: #3a1d12; overflow: hidden; }
  .hero-card, .tag-diagram-card, .tips-card { display: flex; flex-direction: column; height: 100%; justify-content: space-between; }
  .photo-frame { position: relative; width: 100%; height: 540px; border-radius: 24px; overflow: hidden; border: 2.5px solid #c9963e; background: #3d0a12; }
  .pos-crop-hero { width: 100%; height: 880px; object-fit: cover; object-position: center -240px; }
  .text-hero { display: grid; place-items: center; background: linear-gradient(135deg, #5c1723, #3a0c14); color: #fffdf9; text-align: center; padding: 36px; }
  .text-hero-inner { display: flex; flex-direction: column; gap: 16px; }
  .th-kicker { font-size: 22px; font-weight: 700; color: #f6d78e; letter-spacing: 1.5px; }
  .text-hero-inner strong { font-size: 48px; color: #fff; }
  .text-hero-inner span { font-size: 26px; color: #f6ead6; }
  .photo-tag { position: absolute; top: 18px; right: 18px; background: rgba(74, 18, 27, 0.9); color: #fae1a2; border: 1.5px solid #e3b968; padding: 8px 18px; border-radius: 999px; font-size: 20px; font-weight: 700; }
  .purity-chips { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  .chip { border-radius: 20px; padding: 15px 8px; text-align: center; border: 2px solid #e2c591; background: #fff9ef; }
  .chip.gold-hi { background: linear-gradient(135deg, #fff5dc, #f6dea8); border-color: #c99335; }
  .chip .num { display: block; font-size: 32px; font-weight: 700; color: #7a1f28; }
  .chip .sub { display: block; margin-top: 4px; font-size: 20px; font-weight: 700; color: #4a2515; }
  .question-banner { display: flex; align-items: center; gap: 20px; background: linear-gradient(135deg, #5a1622 0%, #3f0e17 100%); color: #fffdf9; padding: 20px 26px; border-radius: 22px; border: 2px solid #dda94e; }
  .q-icon { width: 66px; height: 66px; border-radius: 50%; background: linear-gradient(135deg, #f6d88e, #cb922f); color: #4a121b; font-size: 42px; font-weight: 700; display: grid; place-items: center; flex-shrink: 0; }
  .q-title { font-size: 28px; font-weight: 700; color: #fce3a4; }
  .q-desc { font-size: 22px; color: #f7ead7; margin-top: 4px; line-height: 1.35; }
  .diagram-head { text-align: center; font-size: 25px; font-weight: 700; color: #7a1f28; background: #faecd2; padding: 12px 20px; border-radius: 16px; border: 1.5px solid #ddb97d; }
  .summary-highlight-box { background: linear-gradient(135deg, #5a1622, #3e0d16); color: #fffdf9; border: 2px solid #dda94e; border-radius: 22px; padding: 26px 30px; }
  .sh-label { font-size: 20px; font-weight: 700; color: #f6d88e; letter-spacing: 1px; margin-bottom: 10px; }
  .sh-text { font-size: 26px; line-height: 1.45; color: #fffaf0; }
  .tem-mockup { display: flex; align-items: stretch; background: #fff; border: 3px solid #7a1f28; border-radius: 24px; padding: 22px 26px; }
  .tem-left { flex: 1.25; padding-right: 22px; }
  .tem-divider { width: 3px; border-left: 3px dashed #c79f65; margin: 4px 0; }
  .tem-right { flex: 0.95; padding-left: 22px; display: flex; flex-direction: column; justify-content: space-between; }
  .tem-brand { font-size: 25px; font-weight: 700; color: #8f3d20; margin-bottom: 8px; }
  .tem-sku { font-size: 24px; font-weight: 700; color: #4a151d; background: #f6ead4; padding: 6px 14px; border-radius: 10px; align-self: flex-start; }
  .tem-row { display: flex; justify-content: space-between; font-size: 24px; padding: 6px 10px; border-radius: 10px; }
  .tem-row.hl-row { background: #fff1cf; border: 2px solid #d49a2a; }
  .tem-row.hl-row2 { background: #fdf0ec; border: 2px solid #a84a32; margin-top: 4px; }
  .tem-k { color: #6e5243; font-weight: 700; }
  .tem-v { color: #3a1d12; font-weight: 700; }
  .tem-v.accent { color: #8f3519; font-size: 27px; }
  .tem-v.accent2 { color: #7a1f28; }
  .tem-tccs { font-size: 21px; font-weight: 700; color: #fce3a4; background: #5a1622; padding: 8px 12px; border-radius: 10px; text-align: center; }
  .callout-list { display: flex; flex-direction: column; gap: 15px; }
  .callout-item { display: flex; align-items: center; gap: 18px; background: #fffcf7; border: 2px solid #e4cca4; border-radius: 20px; padding: 16px 20px; }
  .c-badge { min-width: 126px; text-align: center; font-size: 27px; font-weight: 700; padding: 14px 10px; border-radius: 16px; background: linear-gradient(135deg, #f7dc97, #cfa03f); color: #3f180e; }
  .c-badge.copper { background: linear-gradient(135deg, #b55a34, #8c3b1b); color: #fff; }
  .c-badge.burgundy { background: linear-gradient(135deg, #631926, #430f18); color: #fae09c; }
  .c-body strong { display: block; font-size: 25px; color: #3f180e; }
  .c-body span { display: block; font-size: 21px; color: #6b5142; margin-top: 4px; line-height: 1.35; }
  .compare-card, .compare-grid { height: 100%; display: flex; flex-direction: column; gap: 18px; justify-content: space-between; }
  .cmp-col { border-radius: 24px; padding: 20px 24px; border: 2px solid #dfc18d; background: #fff; }
  .cmp-col.col-24k { background: linear-gradient(135deg, #fff9ec 0%, #faecd0 100%); border-color: #cf9b3c; }
  .cmp-col.col-west { flex: 1; display: flex; flex-direction: column; justify-content: space-between; border-color: #9b4d2d; background: #fffdfa; }
  .cmp-header { font-size: 22px; font-weight: 700; color: #8c451e; }
  .cmp-header.west { color: #7a1f28; }
  .cmp-codes { font-size: 34px; font-weight: 700; color: #4a151d; margin: 4px 0 10px; }
  .cmp-codes.west { color: #9b4d2d; }
  .cmp-points { list-style: none; display: flex; flex-direction: column; gap: 9px; }
  .cmp-points li { font-size: 23px; line-height: 1.35; padding-left: 28px; position: relative; color: #3a1d12; }
  .cmp-points li::before { content: '◆'; position: absolute; left: 0; color: #c78d2c; }
  .mini-showcase { display: flex; align-items: center; gap: 20px; background: #fbf2e2; border: 1.5px solid #e3c491; border-radius: 18px; padding: 12px 16px; margin: 8px 0; }
  .pos-crop-mini { width: 190px; height: 180px; border-radius: 14px; object-fit: cover; object-position: center 48%; border: 2px solid #cfa049; flex-shrink: 0; }
  .mini-tag { display: inline-block; font-size: 17px; font-weight: 700; color: #7a1f28; background: #f6e1ba; padding: 4px 12px; border-radius: 999px; }
  .mini-name { font-size: 27px; font-weight: 700; color: #4a151d; margin-top: 6px; }
  .mini-sku { font-size: 20px; color: #6b5142; margin-top: 4px; }
  .tips-top { display: flex; gap: 22px; align-items: stretch; height: 350px; }
  .tips-photo-box { width: 330px; border-radius: 22px; overflow: hidden; border: 2px solid #cfa049; position: relative; background: #3d0a12; flex-shrink: 0; }
  .pos-crop-side { width: 100%; height: 455px; object-fit: cover; object-position: center -65px; }
  .mini-caption { position: absolute; bottom: 0; inset-inline: 0; background: rgba(74, 18, 27, 0.92); color: #fae09e; font-size: 18px; font-weight: 700; text-align: center; padding: 8px; }
  .tips-head-box { flex: 1; background: linear-gradient(145deg, #5d1724 0%, #3d0d16 100%); border-radius: 22px; border: 2px solid #dda94e; padding: 26px; display: flex; flex-direction: column; justify-content: center; color: #fffdf9; }
  .tips-kicker { font-size: 21px; font-weight: 700; color: #f7d78c; letter-spacing: 1px; }
  .tips-big { font-size: 38px; font-weight: 700; line-height: 1.3; margin: 14px 0; color: #fff; }
  .tips-cert { font-size: 21px; font-weight: 700; color: #430f18; background: #f5d487; padding: 8px 16px; border-radius: 12px; align-self: flex-start; }
  .checklist { display: flex; flex-direction: column; gap: 16px; flex: 1; justify-content: center; margin-top: 16px; }
  .chk-row { display: flex; align-items: center; gap: 20px; background: #fffcf7; border: 2px solid #e1c391; border-radius: 20px; padding: 18px 22px; }
  .chk-num { width: 56px; height: 56px; border-radius: 50%; background: linear-gradient(135deg, #7a1f28, #53121b); color: #fce3a4; font-size: 28px; font-weight: 700; display: grid; place-items: center; flex-shrink: 0; }
  .chk-text { font-size: 25px; line-height: 1.35; color: #3a1d12; font-weight: 600; }
  .subtitle-stage { margin-top: 26px; height: 276px; border-radius: 28px; background: linear-gradient(180deg, #561521 0%, #3b0c15 100%); border: 2.5px solid #e0b25b; box-shadow: 0 16px 36px rgba(74, 18, 27, 0.28); display: flex; align-items: flex-start; justify-content: center; padding-top: 16px; }
  .sub-pill-label { font-size: 18px; font-weight: 700; letter-spacing: 1.6px; color: #fae09e; background: rgba(244, 210, 132, 0.14); border: 1px solid rgba(244, 210, 132, 0.45); padding: 4px 18px; border-radius: 999px; }
  .footer { margin-top: 24px; height: 280px; border-radius: 26px; background: linear-gradient(135deg, #fffdf9 0%, #fcf3e3 100%); border: 2px solid #cfa04c; padding: 22px 28px; display: flex; align-items: center; justify-content: space-between; color: #3a1d12; }
  .footer-left { flex: 1; padding-right: 20px; }
  .f-shop { font-size: 31px; font-weight: 700; color: #7a1f28; }
  .f-line { font-size: 22px; color: #4a2315; margin-top: 8px; font-weight: 700; }
  .f-addr { font-size: 20px; color: #6b5142; margin-top: 6px; line-height: 1.35; }
  .f-note { font-size: 18px; color: #8f3d20; margin-top: 10px; font-weight: 700; }
  .qr-box { width: 176px; text-align: center; flex-shrink: 0; }
  .qr-box img { width: 148px; height: 148px; border-radius: 14px; border: 2px solid #cfa04c; background: #fff; padding: 6px; }
  .qr-label { font-size: 17px; font-weight: 700; color: #4a151d; margin-top: 6px; }
</style>
</head>
<body>
  <div class="canvas">
    <div class="gold-border"></div>
    <div class="header">
      ${logoHtml}
      <div class="header-copy">
        <div class="eyebrow-row">
          <span class="eyebrow">${escHtml(spec.eyebrow || 'CẨM NANG NGÀNH VÀNG · KIM BẢO LÂM')}</span>
          <span class="step-dots">${dots}</span>
        </div>
        <div class="main-title">${escHtml(String(spec.title || '').toUpperCase())}</div>
        <div class="sub-badge">${escHtml(scene.badge)}</div>
      </div>
    </div>
    <div class="stage">${stageHtml}</div>
    <div class="subtitle-stage"><div class="sub-pill-label">🔊 THUYẾT MINH  ·  KIM BẢO LÂM</div></div>
    <div class="footer">
      <div class="footer-left">
        <div class="f-shop">TIỆM VÀNG KIM BẢO LÂM</div>
        <div class="f-line">📞 0899 979 797   ·   🌐 tiemvangkimbaolam.id.vn</div>
        <div class="f-addr">📍 59/1 Nguyễn Thị Tươi, KP. Tân Hiệp, P. Tân Đông Hiệp, TP.HCM</div>
        <div class="f-note">Áp dụng tiêu chuẩn cơ sở TCCS 01:2026/KBL · Thông tin cẩm nang tham khảo</div>
      </div>
      <div class="qr-box">
        <img src="${qrUrl}" alt="QR Website" />
        <div class="qr-label">Xem mẫu &amp; bảng giá</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function renderSceneCards({ story, jobId, lease, bridge, tools, run, dir, transparentOverlays = false }) {
  const spec = story?.guideSpec;
  if (!spec || !Array.isArray(spec.scenes) || spec.scenes.length !== 4) {
    throw new Error('Hồ sơ cẩm nang cần đủ 4 phân cảnh.');
  }
  if (!tools.chrome) {
    throw new Error('Cần Google Chrome trên máy Windows để kết xuất thẻ đồ họa 9:16.');
  }
  fs.mkdirSync(dir, { recursive: true });
  const qrPath = path.join(dir, 'guide-qr.png');
  await qr.toFile(qrPath, 'https://tiemvangkimbaolam.id.vn', { width: 240, margin: 1, errorCorrectionLevel: 'M' });
  const logoPath = findLogo();
  const products = await fetchGuideProductPhotos({ story, jobId, lease, bridge, dir });

  const pngs = [], overlayPngs = [], jpgs = [];
  for (let i = 0; i < 4; i++) {
    const htmlFile = path.join(dir, `guide-scene-${i}.html`);
    const pngFile = path.join(dir, `guide-scene-${i}.png`);
    const jpgFile = path.join(dir, `guide-card-${i}.jpg`);
    fs.writeFileSync(htmlFile, buildSceneHtml({ spec, sceneIndex: i, products, qrPath, logoPath, transparent: false }), 'utf8');
    await run(tools.chrome, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1', '--window-size=1080,1920',
      '--screenshot=' + pngFile, fileUrl(htmlFile)
    ], dir, 5);
    await run(tools.ffmpeg, ['-y', '-nostdin', '-i', pngFile, '-frames:v', '1', '-q:v', '4', jpgFile], dir, 5);
    pngs.push(pngFile);
    jpgs.push(jpgFile);
    if (transparentOverlays) {
      const ovHtml = path.join(dir, `guide-ov-${i}.html`);
      const ovPng = path.join(dir, `guide-ov-${i}.png`);
      fs.writeFileSync(ovHtml, buildSceneHtml({ spec, sceneIndex: i, products, qrPath, logoPath, transparent: true }), 'utf8');
      await run(tools.chrome, [
        '--headless=new', '--disable-gpu', '--hide-scrollbars',
        '--force-device-scale-factor=1', '--window-size=1080,1920',
        '--default-background-color=00000000',
        '--screenshot=' + ovPng, fileUrl(ovHtml)
      ], dir, 5);
      overlayPngs.push(ovPng);
    }
  }
  return { pngs, overlayPngs, jpgs };
}

function buildGuideAss(timings, totalDuration) {
  const pages = [];
  let page = [], chars = 0;
  for (const w of timings) {
    const t = String(w.text || '').trim();
    if (!t) continue;
    const prevSentence = page.length && /[.!?:;]$/.test(page[page.length - 1].text);
    const prevClause = page.length >= 4 && /[,]$/.test(page[page.length - 1].text);
    if (page.length && (chars + t.length > 44 || page.length >= 9 || prevSentence || prevClause)) {
      pages.push(page); page = []; chars = 0;
    }
    page.push({ text: t, start: Number(w.start), end: Number(w.end) });
    chars += t.length + 1;
  }
  if (page.length) pages.push(page);

  const fmtTime = s => {
    const centis = Math.round(Math.max(0, s) * 100);
    return Math.floor(centis / 360000) + ':' + String(Math.floor(centis / 6000) % 60).padStart(2, '0') + ':' + String(Math.floor(centis / 100) % 60).padStart(2, '0') + '.' + String(centis % 100).padStart(2, '0');
  };
  const esc = s => String(s).replace(/[\\{}]/g, '');

  const header = [
    '[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: GuideSub,Be Vietnam Pro,52,&H008AE2FF,&H00F8FDFF,&H000D0726,&H800D0726,1,0,0,0,100,100,0.4,0,1,3.4,1.6,5,90,90,40,1',
    '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
  ].join('\n') + '\n';

  const events = pages.map((p, i) => {
    const start = p[0].start;
    const end = Math.min(totalDuration, pages[i + 1]?.[0].start ?? (p[p.length - 1].end + 0.45));
    const splitIdx = p.map(x => x.text).join(' ').length > 22 && p.length >= 4 ? Math.ceil(p.length / 2) : -1;
    const text = p.map((w, j) => {
      const durCs = Math.max(1, Math.round(((p[j + 1]?.start ?? w.end) - w.start) * 100));
      const br = j === splitIdx ? '\\N' : (j > 0 ? ' ' : '');
      return `${br}{\\kf${durCs}}${esc(w.text)}`;
    }).join('');
    return `Dialogue: 0,${fmtTime(start)},${fmtTime(end)},GuideSub,,0,0,0,,{\\an5\\pos(540,1395)\\fad(70,70)}${text}`;
  });
  return header + events.join('\n') + '\n';
}

async function createGuideImages({ job, lease, bridge, config, workDir }) {
  job = structuredClone(job);
  const renderMod = require('./render.cjs');
  const tools = renderMod.preflight(config);
  const story = job.context.story;
  if (story?.kind !== 'guide' || !story.guideSpec) throw new Error('Chỉ dựng thẻ cẩm nang từ hồ sơ đã chốt.');
  const hash = crypto.createHash('sha256').update(JSON.stringify({ spec: story.guideSpec, products: story.guideProducts, v: GUIDE_THEME_VERSION })).digest('hex');
  const dir = path.join(workDir, job.storyId, 'guide-img-' + hash);
  const { jpgs } = await renderSceneCards({ story, jobId: job.id, lease, bridge, tools, run: renderMod.run, dir });
  const rows = [];
  for (const idx of [0, 1, 3]) {
    const file = jpgs[idx];
    const v = await bridge.request('/api/worker/assets?storyId=' + job.storyId + '&purpose=news-image', 'POST', fs.readFileSync(file), { 'Content-Type': 'image/jpeg', 'x-kbl-job-id': job.id, 'x-kbl-job-lease': lease });
    rows.push({ assetId: v.assetId, caption: story.guideSpec.title + ' · ' + story.guideSpec.scenes[idx].badge });
  }
  return { rows };
}

async function renderGuideVideo({ story, jobId, lease, bridge, tools, run, dir, timings, duration, audioFile = 'voice.mp3', brollFile = null }) {
  const hasBroll = !!(brollFile && fs.existsSync(path.join(dir, brollFile)));
  const { pngs, overlayPngs, jpgs } = await renderSceneCards({ story, jobId, lease, bridge, tools, run, dir, transparentOverlays: hasBroll });
  const scenes = story.guideSpec.scenes;
  let cursor = 0;
  const sceneStarts = [];
  for (let i = 0; i < scenes.length; i++) {
    const count = String(scenes[i].text || '').trim().split(/\s+/).filter(Boolean).length;
    const slice = timings.slice(cursor, cursor + count);
    sceneStarts.push(i === 0 ? 0 : (slice[0]?.start ?? (duration * i / scenes.length)));
    cursor += count;
  }

  const fontsDir = path.join(dir, 'guide-fonts');
  fs.mkdirSync(fontsDir, { recursive: true });
  for (const f of ['BeVietnamPro-Regular.ttf', 'BeVietnamPro-Bold.ttf']) {
    fs.copyFileSync(path.join(__dirname, 'card-assets', f), path.join(fontsDir, f));
  }
  fs.writeFileSync(path.join(dir, 'captions.ass'), buildGuideAss(timings, duration), 'utf8');

  const fps = 24, fadeDur = 0.42;
  const offsets = scenes.map((_, i) => i === 0 ? 0 : Math.max(0.2, sceneStarts[i] - fadeDur * 0.5));
  const segDurations = scenes.map((_, i) => {
    if (i === 0) return offsets[1] + fadeDur;
    if (i < scenes.length - 1) return (offsets[i + 1] - offsets[i]) + fadeDur;
    return (duration - offsets[i]) + 0.6;
  });

  const ffInputs = [], filterParts = [];
  const totalSec = duration.toFixed(3);
  if (hasBroll && overlayPngs.length === scenes.length) {
    ffInputs.push('-i', brollFile);
    for (let i = 0; i < scenes.length; i++) {
      const segDur = i < scenes.length - 1 ? Math.max(0.2, sceneStarts[i + 1] - sceneStarts[i]) : Math.max(0.4, duration - sceneStarts[i]);
      ffInputs.push('-loop', '1', '-framerate', String(fps), '-t', segDur.toFixed(3), '-i', path.basename(overlayPngs[i]));
      filterParts.push(`[${i + 1}:v]format=rgba,setsar=1[ov${i}]`);
    }
    ffInputs.push('-i', audioFile);
    filterParts.push(scenes.map((_, i) => `[ov${i}]`).join('') + `concat=n=${scenes.length}:v=1:a=0[ovall]`);
    filterParts.push(`[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=${fps},setsar=1,format=yuv420p[bg]`);
    filterParts.push(`[bg][ovall]overlay=0:0:shortest=1[vcomp]`);
    filterParts.push(`[vcomp]drawbox=x=64:y=251:w=952:h=5:color=0xcfa04c@0.35:t=fill[vtrack]`);
    filterParts.push(`color=c=0x7a1f28:s=56x5:r=${fps}:d=${totalSec}[prog]`);
    filterParts.push(`[vtrack][prog]overlay=x='64+896*clip(t/${totalSec},0,1)':y=251:shortest=1[vprog]`);
    filterParts.push(`[vprog]crop=1080:1920:0:0,subtitles=filename=captions.ass:fontsdir=guide-fonts[vout]`);
    await run(tools.ffmpeg, [
      '-y', '-nostdin', ...ffInputs,
      '-filter_complex', filterParts.join(';'),
      '-map', '[vout]', '-map', `${scenes.length + 1}:a`,
      '-t', totalSec, '-r', String(fps),
      '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast', '-crf', '20',
      '-maxrate', '2000k', '-bufsize', '4000k', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '128k', '-af', 'apad', '-movflags', '+faststart',
      'video.building.mp4'
    ], dir, 30);
    return { posterFiles: [jpgs[0], jpgs[1], jpgs[3]] };
  }

  for (let i = 0; i < scenes.length; i++) {
    const phase = (i * 1.5).toFixed(2);
    ffInputs.push('-loop', '1', '-framerate', String(fps), '-t', (segDurations[i] + 0.15).toFixed(3), '-i', path.basename(pngs[i]));
    filterParts.push(`[${i}:v]scale=1108:1970:force_original_aspect_ratio=increase,crop=1080:1920:x='14+12*sin(t*0.55+${phase})':y='25+16*cos(t*0.42+${phase})',format=yuv420p,setsar=1[v${i}]`);
  }
  ffInputs.push('-i', audioFile);

  let prev = 'v0';
  for (let i = 1; i < scenes.length; i++) {
    const next = `xf${i}`;
    const transition = i % 2 === 1 ? 'smoothleft' : 'fade';
    filterParts.push(`[${prev}][v${i}]xfade=transition=${transition}:duration=${fadeDur}:offset=${offsets[i].toFixed(3)}[${next}]`);
    prev = next;
  }

  filterParts.push(`[${prev}]drawbox=x=64:y=251:w=952:h=5:color=0xcfa04c@0.28:t=fill[vtrack]`);
  filterParts.push(`color=c=0x7a1f28:s=56x5:r=${fps}:d=${totalSec}[prog]`);
  filterParts.push(`[vtrack][prog]overlay=x='64+896*clip(t/${totalSec},0,1)':y=251:shortest=1[vprog]`);
  filterParts.push(`[vprog]crop=1080:1920:0:0,subtitles=filename=captions.ass:fontsdir=guide-fonts[vout]`);

  await run(tools.ffmpeg, [
    '-y', '-nostdin', ...ffInputs,
    '-filter_complex', filterParts.join(';'),
    '-map', '[vout]', '-map', `${scenes.length}:a`,
    '-t', totalSec, '-r', String(fps),
    '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast', '-crf', '20',
    '-maxrate', '1800k', '-bufsize', '3600k', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', '-af', 'apad', '-movflags', '+faststart',
    'video.building.mp4'
  ], dir, 30);

  return { posterFiles: [jpgs[0], jpgs[1], jpgs[3]] };
}

module.exports = { GUIDE_THEME_VERSION, createGuideImages, renderGuideVideo };
