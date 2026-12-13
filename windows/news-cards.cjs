'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), cp = require('node:child_process'), qr = require('./qr.bundle.cjs');
const NEWS_CARD_THEME_VERSION = 3;
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fileUrl = p => 'file:///' + path.resolve(p).replace(/\\/g, '/');

function wrap(s, width) {
  const out = []; let row = '';
  for (const word of clean(s).split(' ')) {
    if (row && (row + ' ' + word).length > width) { out.push(row); row = word; }
    else row += (row ? ' ' : '') + word;
  }
  if (row) out.push(row);
  return out.join('\n');
}

function run(exe, args, cwd) {
  return new Promise((resolve, reject) => {
    const p = cp.spawn(exe, args, { cwd, windowsHide: true, shell: false, stdio: ['ignore', 'ignore', 'pipe'] }); let err = '';
    const timer = setTimeout(() => { p.kill(); reject(Error('Dựng thẻ tin local quá hạn.')); }, 120000);
    p.stderr.on('data', b => err = (err + b).slice(-1600)); p.on('error', e => { clearTimeout(timer); reject(e); });
    p.on('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(Error('Thẻ tin local: ' + err)); });
  });
}

function findChrome() {
  const candidates = [
    process.env.KBL_CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ];
  return candidates.find(p => typeof p === 'string' && p && fs.existsSync(p)) || null;
}

function findLogo() {
  const candidates = [
    'D:/KBL/POS/KimBaoLam_POS_TichHop_20260818/kbl-pos-logo.png',
    'D:/KBL/kbl-web/public/kbl-logo.png',
    path.join(__dirname, 'EXTENSION/icon128.png')
  ];
  return candidates.find(p => fs.existsSync(p)) || null;
}

function findEditorialBanner(index) {
  const candidates = index === 0
    ? ['D:/KBL/POS/KimBaoLam_POS_TichHop_20260818/KBL_WINDOWS_MOI/news-assets/gold.png']
    : ['D:/KBL/POS/KimBaoLam_POS_TichHop_20260818/KBL_WINDOWS_MOI/news-assets/economy.png', 'D:/KBL/POS/KimBaoLam_POS_TichHop_20260818/KBL_WINDOWS_MOI/news-assets/gold.png'];
  return candidates.find(p => fs.existsSync(p)) || null;
}

function splitBullets(body) {
  const sentences = clean(body).split(/(?<=[.!?])\s+/).map(clean).filter(s => s.length >= 10);
  if (sentences.length <= 2) return sentences.length ? sentences : [clean(body)];
  const mid = Math.ceil(sentences.length / 2);
  return [sentences.slice(0, mid).join(' '), sentences.slice(mid).join(' ')];
}

function buildNewsCardHtml({ card: c, index, qrFile, logoFile, bannerFile }) {
  const fontReg = fileUrl(path.join(__dirname, 'card-assets/BeVietnamPro-Regular.ttf'));
  const fontBold = fileUrl(path.join(__dirname, 'card-assets/BeVietnamPro-Bold.ttf'));
  const timeStr = new Date(c.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hour12: false });
  const sources = [...new Set(c.sources || [])].join(' · ') || 'Nguồn công khai xác thực';
  const bullets = splitBullets(c.body);
  const step = index + 1;
  const dots = [1, 2].map(i => `<span class="dot ${i === step ? 'active' : i < step ? 'done' : ''}"></span>`).join('');

  const stageHtml = index === 0
    ? `
      <div class="news-hero-img">
        ${bannerFile ? `<img src="${fileUrl(bannerFile)}" alt="Đồ họa thị trường vàng" />` : ''}
        <span class="news-img-badge">ĐỒ HỌA DỮ LIỆU THAM KHẢO · KHÔNG PHẢI ẢNH SỰ KIỆN</span>
      </div>
      <div class="news-bullets">
        ${bullets.slice(0, 2).map((b, k) => `
          <div class="nb-item">
            <b>0${k + 1} · DỮ KIỆN THỊ TRƯỜNG</b>
            <p>${escHtml(b)}</p>
          </div>`).join('')}
      </div>
      <div class="source-bar">
        <span>Nguồn: ${escHtml(sources)}</span>
        <span>Chốt tin: ${escHtml(timeStr)}</span>
      </div>`
    : `
      <div class="news-hero-img" style="height:210px;">
        ${bannerFile ? `<img src="${fileUrl(bannerFile)}" alt="Đồ họa kinh tế" />` : ''}
        <span class="news-img-badge">TỔNG HỢP DỮ KIỆN · KIM BẢO LÂM</span>
      </div>
      <div class="news-bullets">
        <div class="nb-item">
          <b>✦ ĐIỂM CẦN THEO DÕI &amp; NGUỒN ĐỐI CHIẾU</b>
          <p>${escHtml(clean(c.body))}</p>
        </div>
      </div>
      <div class="qr-cta burgundy-glow">
        <div class="qr-frame"><img src="${fileUrl(qrFile)}" alt="QR Tin tức" /></div>
        <div class="qr-info">
          <span>NGUỒN: ${escHtml(sources)}</span>
          <h3>ĐỌC ĐẦY ĐỦ BẢN TIN &amp; BẢNG GIÁ LIVE</h3>
          <p>Chốt tin lúc <strong>${escHtml(timeStr)}</strong> · Xem cập nhật chính thức tại <strong>tiemvangkimbaolam.id.vn/tin-tuc</strong>.</p>
        </div>
      </div>`;

  return `<!doctype html><html lang="vi"><head><meta charset="utf-8" /><style>
  @font-face { font-family: 'Be Vietnam Pro'; src: url('${fontReg}') format('truetype'); font-weight: 400; }
  @font-face { font-family: 'Be Vietnam Pro'; src: url('${fontBold}') format('truetype'); font-weight: 700; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px; height: 1920px; overflow: hidden;
    font-family: 'Be Vietnam Pro', sans-serif;
    background:
      radial-gradient(circle at 18% 12%, rgba(235, 194, 110, 0.34), transparent 44%),
      radial-gradient(circle at 86% 82%, rgba(122, 31, 40, 0.16), transparent 48%),
      linear-gradient(168deg, #FFFDF7 0%, #FAF0DC 46%, #F3E0BC 100%);
    color: #2B1610; position: relative;
  }
  .ornament-border { position: absolute; inset: 24px; border-radius: 34px; border: 3px solid rgba(198, 146, 52, 0.55); box-shadow: inset 0 0 0 8px rgba(198, 146, 52, 0.10); pointer-events: none; }
  .header { position: absolute; top: 52px; left: 56px; right: 56px; height: 174px; display: flex; flex-direction: column; justify-content: space-between; }
  .brand-row { display: flex; align-items: center; justify-content: space-between; }
  .brand-left { display: flex; align-items: center; gap: 16px; }
  .brand-logo { width: 76px; height: 76px; object-fit: contain; }
  .brand-meta span { display: block; font-size: 18px; font-weight: 700; letter-spacing: 2px; color: #8D5B16; }
  .brand-meta strong { display: block; font-size: 32px; font-weight: 700; color: #6E1822; margin-top: 2px; }
  .step-dots { display: flex; gap: 10px; align-items: center; }
  .dot { width: 14px; height: 14px; border-radius: 99px; background: rgba(110,24,34,0.18); }
  .dot.done { background: #C89336; }
  .dot.active { width: 44px; background: linear-gradient(90deg, #6E1822, #A82836); }
  .badge-row { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; }
  .scene-badge { display: inline-flex; align-items: center; gap: 10px; background: linear-gradient(135deg, #6E1822, #4E0F17); color: #FCE2A8; font-size: 20px; font-weight: 700; padding: 9px 22px; border-radius: 999px; border: 2px solid #D9AC5B; }
  .scene-counter { font-size: 21px; font-weight: 700; color: #8A5A19; }
  .headline-wrap { position: absolute; top: 256px; left: 56px; right: 56px; text-align: center; }
  .headline-wrap h1 { font-size: ${c.title.length > 70 ? 34 : 40}px; line-height: 1.22; font-weight: 700; color: #5E131C; }
  .stage { position: absolute; top: 404px; left: 52px; right: 52px; height: 874px; display: flex; flex-direction: column; justify-content: center; gap: 16px; }
  .news-hero-img { width: 100%; height: 260px; border-radius: 22px; overflow: hidden; border: 2.5px solid #D5A349; position: relative; background: linear-gradient(135deg, #6E1822, #3A0A11); }
  .news-hero-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .news-img-badge { position: absolute; bottom: 14px; left: 16px; background: rgba(74, 14, 22, 0.90); color: #FCE2A8; border: 1.5px solid #E5B95E; padding: 6px 16px; border-radius: 999px; font-size: 16px; font-weight: 700; }
  .news-bullets { display: flex; flex-direction: column; gap: 14px; }
  .nb-item { background: #FFFDF9; border: 2px solid #E1C284; border-left: 7px solid #7A1822; border-radius: 18px; padding: 18px 22px; }
  .nb-item b { display: block; font-size: 20px; color: #5E131C; margin-bottom: 6px; }
  .nb-item p { font-size: ${c.body.length > 360 ? 19 : 21}px; color: #3F2A1E; line-height: 1.46; }
  .source-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #FBF1DF; border: 1.5px solid #DFBE7D; border-radius: 16px; padding: 13px 20px; font-size: 17px; color: #684934; font-weight: 700; }
  .qr-cta { background: linear-gradient(135deg, #FFF6DF, #FBE7B9); border: 3px solid #C68E29; border-radius: 26px; padding: 20px 24px; display: flex; align-items: center; gap: 22px; }
  .burgundy-glow { box-shadow: 0 22px 48px rgba(110, 24, 34, 0.16), 0 0 0 2px rgba(217, 172, 91, 0.50); }
  .qr-frame { width: 160px; height: 160px; background: #FFFDF8; padding: 8px; border: 3px solid #6E1822; border-radius: 18px; flex-shrink: 0; }
  .qr-frame img { width: 100%; height: 100%; display: block; }
  .qr-info span { display: block; font-size: 15.5px; font-weight: 700; color: #8A5610; }
  .qr-info h3 { font-size: 27px; color: #6E1822; margin: 6px 0 8px; line-height: 1.22; }
  .qr-info p { font-size: 18.5px; color: #4A3224; line-height: 1.42; }
  .footer-strip { position: absolute; left: 52px; right: 52px; top: 1524px; background: rgba(255, 252, 245, 0.90); border: 2px solid #D8B46C; border-radius: 20px; padding: 16px 22px; text-align: center; font-size: 18px; font-weight: 700; color: #6E1822; }
  .footer-brand { position: absolute; left: 52px; right: 52px; bottom: 52px; height: 160px; background: linear-gradient(135deg, #6E1822 0%, #4A0E16 100%); border: 2.5px solid #DDA94E; border-radius: 24px; padding: 22px 30px; color: #FFF8EB; display: flex; align-items: center; justify-content: space-between; }
  .fb-left strong { display: block; font-size: 25px; color: #FDE3A7; margin-bottom: 6px; white-space: nowrap; }
  .fb-left span { display: block; font-size: 19px; opacity: 0.94; }
  .fb-right { text-align: right; }
  .fb-right .hotline { font-size: 32px; font-weight: 700; color: #FFE19C; }
  .fb-right .site { font-size: 20px; color: #F5D798; margin-top: 4px; }
</style></head><body>
  <div class="ornament-border"></div>
  <div class="header">
    <div class="brand-row">
      <div class="brand-left">
        ${logoFile ? `<img class="brand-logo" src="${fileUrl(logoFile)}" alt="KBL" />` : ''}
        <div class="brand-meta">
          <span>BẢN TIN THỊ TRƯỜNG VÀNG TỰ ĐỘNG</span>
          <strong>TIỆM VÀNG KIM BẢO LÂM</strong>
        </div>
      </div>
      <div class="step-dots">${dots}</div>
    </div>
    <div class="badge-row">
      <div class="scene-badge">✦ ${escHtml(clean(c.label || 'TIÊU ĐIỂM THỊ TRƯỜNG'))}</div>
      <div class="scene-counter">${step} / 2</div>
    </div>
  </div>
  <div class="headline-wrap"><h1>${escHtml(clean(c.title))}</h1></div>
  <div class="stage">${stageHtml}</div>
  <div class="footer-strip">${escHtml(clean(c.disclaimer || 'Thông tin tham khảo có nguồn & thời điểm rõ ràng · Không phải khuyến nghị đầu tư'))}</div>
  <div class="footer-brand">
    <div class="fb-left">
      <strong>TIỆM VÀNG KIM BẢO LÂM · TÂN ĐÔNG HIỆP</strong>
      <span>59/1 Nguyễn Thị Tươi, P. Tân Đông Hiệp, TP. Hồ Chí Minh</span>
    </div>
    <div class="fb-right">
      <div class="hotline">0899 979 797</div>
      <div class="site">tiemvangkimbaolam.id.vn</div>
    </div>
  </div>
</body></html>`;
}

async function createNewsImages({ job, lease, bridge, config, workDir }) {
  job = structuredClone(job);
  const story = job.context.story, cards = job.context.newsCards;
  if (story?.kind !== 'news' || story.newsPolicy !== 'api-local-news-v1' || cards?.length !== 2 || job.context.outputs.review?.approved !== true) {
    throw Error('Chỉ dựng thẻ tin từ bản API đã được kiểm tra.');
  }
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(job.storyId || '') || cards.some(c => typeof c.title !== 'string' || c.title.length > 150 || typeof c.body !== 'string' || c.body.length > 700 || !Array.isArray(c.sources) || c.sources.length > 3 || !Number.isFinite(c.at))) {
    throw Error('Đầu vào thẻ tin vượt giới hạn.');
  }
  const hash = crypto.createHash('sha256').update(JSON.stringify(cards)).digest('hex');
  const dir = path.join(workDir, job.storyId, hash + '-v' + NEWS_CARD_THEME_VERSION);
  fs.mkdirSync(dir, { recursive: true });
  for (const [kind, name] of Object.entries({ regular: 'BeVietnamPro-Regular.ttf', bold: 'BeVietnamPro-Bold.ttf' })) {
    fs.copyFileSync(path.join(__dirname, 'card-assets', name), path.join(dir, 'news-' + kind + '.ttf'));
  }
  const tools = require('./render.cjs').toolsFor(config), chrome = findChrome(), logoFile = findLogo(), rows = [];
  const qrFile = path.join(dir, 'news-qr.png');
  await qr.toFile(qrFile, 'https://tiemvangkimbaolam.id.vn/tin-tuc', { width: 220, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#5C121B', light: '#FFFDF8' } });

  for (let i = 0; i < cards.length; i++) {
    const c = cards[i], prefix = 'news-' + i, output = prefix + '.jpg';
    if (chrome) {
      const htmlFile = path.join(dir, prefix + '.html'), pngFile = path.join(dir, prefix + '.png');
      fs.writeFileSync(htmlFile, require('./luxury-layout.cjs').decorate(buildNewsCardHtml({ card: c, index: i, qrFile, logoFile, bannerFile: findEditorialBanner(i) })), 'utf8');
      await run(chrome, [
        '--headless=new', '--disable-gpu', '--hide-scrollbars',
        '--force-device-scale-factor=1', '--window-size=1080,1920',
        '--screenshot=' + pngFile, fileUrl(htmlFile)
      ], dir);
      await run(tools.ffmpeg, ['-y', '-nostdin', '-i', path.basename(pngFile), '-frames:v', '1', '-q:v', '2', output], dir);
      try { fs.rmSync(pngFile, { force: true }); } catch {}
    } else {
      const filters = [];
      const draw = (name, value, x, y, size, color = '0x2b1610', font = 'regular') => { const file = prefix + '-' + name + '.txt'; fs.writeFileSync(path.join(dir, file), value, 'utf8'); filters.push(`drawtext=fontfile=news-${font}.ttf:textfile=${file}:expansion=none:x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}:line_spacing=12`); };
      filters.push('drawbox=x=28:y=28:w=1024:h=1864:color=0xd5a349:t=2', 'drawbox=x=30:y=30:w=1020:h=200:color=0xfaf0dc:t=fill', 'drawbox=x=64:y=530:w=6:h=820:color=0x6e1822:t=fill');
      draw('brand', 'KIM BẢO LÂM', 64, 72, 49, '0x6e1822', 'bold'); draw('kind', c.label, 64, 151, 22, '0x6e1822', 'bold');
      draw('title', wrap(c.title, c.title.length > 100 ? 34 : 30), 64, 290, c.title.length > 100 ? 42 : 50, '0x2b1610', 'bold');
      draw('body', wrap(c.body, c.body.length > 430 ? 43 : 38), 98, 560, c.body.length > 430 ? 36 : 42);
      draw('sources', 'Nguồn: ' + [...new Set(c.sources)].join(' · '), 64, 1410, 23, '0x543a2c');
      draw('time', 'Chốt tin: ' + new Date(c.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false }), 64, 1475, 25, '0x543a2c');
      draw('domain', 'tiemvangkimbaolam.id.vn', 64, 1600, 27, '0x6e1822', 'bold');
      draw('note', wrap(c.disclaimer, 57), 64, 1830, 24, '0x6e1822');
      await run(tools.ffmpeg, ['-y', '-nostdin', '-threads', '1', '-filter_threads', '1', '-f', 'lavfi', '-i', 'color=c=0xfffdf7:s=1080x1920', '-vf', filters.join(','), '-frames:v', '1', '-q:v', '2', output], dir);
    }
    const bytes = fs.readFileSync(path.join(dir, output)), expected = crypto.createHash('sha256').update(bytes).digest('hex');
    const saved = await bridge.request('/api/worker/assets?storyId=' + job.storyId + '&purpose=news-image', 'POST', bytes, { 'Content-Type': 'image/jpeg', 'x-kbl-job-id': job.id, 'x-kbl-job-lease': lease });
    if (saved.assetId !== expected) throw Error('Thẻ tin chưa có xác nhận đúng hash.');
    rows.push({ assetId: saved.assetId, caption: 'Đồ họa local từ dữ kiện và nguồn đã kiểm tra; không phải ảnh chụp sự kiện.' });
  }
  fs.writeFileSync(path.join(dir, 'news-card-receipt.json'), JSON.stringify({ hash, cards, rows }));
  return { rows, newsCardHash: hash };
}

module.exports = { createNewsImages, wrap, NEWS_CARD_THEME_VERSION };
