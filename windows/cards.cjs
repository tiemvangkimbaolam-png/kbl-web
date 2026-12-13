'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), cp = require('node:child_process'), qr = require('./qr.bundle.cjs');
const THEME_VERSION = 5;
const THEME = Object.freeze({ paper: '0xfffdf7', peach: '0xfaf0dc', copper: '0x6e1822', ink: '0x2b1610', muted: '0x543a2c', line: '0xd5a349' });
const money = n => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0)) + ' đ';
const clean = s => String(s || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fileUrl = p => 'file:///' + path.resolve(p).replace(/\\/g, '/');

function lines(value, width, max = 2) {
    const words = clean(value).split(' '), out = []; let row = '';
    for (const word of words) {
        if (row && (row + ' ' + word).length > width) { out.push(row); row = word; } else row += (row ? ' ' : '') + word;
    }
    if (row) out.push(row);
    return out.length > max ? [...out.slice(0, max - 1), out[max - 1].slice(0, width - 1) + '…'].join('\n') : out.join('\n');
}

function run(exe, args, cwd) {
    return new Promise((resolve, reject) => {
        const p = cp.spawn(exe, args, { cwd, windowsHide: true, shell: false, stdio: ['ignore', 'ignore', 'pipe'] }); let err = '';
        const timer = setTimeout(() => { p.kill(); reject(Error('Dựng thẻ ảnh quá hạn.')); }, 120000);
        p.stderr.on('data', b => err = (err + b).slice(-2500)); p.on('error', e => { clearTimeout(timer); reject(e); });
        p.on('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(Error('Không dựng được ảnh: ' + err.slice(-900))); });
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

function copyFonts(dir) {
    for (const [name, file] of Object.entries({ regular: 'BeVietnamPro-Regular.ttf', bold: 'BeVietnamPro-Bold.ttf', brand: 'PlayfairDisplay-Bold.ttf' })) {
        const source = path.join(__dirname, 'card-assets', file);
        if (!fs.existsSync(source)) throw Error('Thiếu font mẫu local worker: ' + file);
        fs.copyFileSync(source, path.join(dir, 'kbl-' + name + '.ttf'));
    }
}

function validate({ product, prices, at, source }) {
    if (!Number.isFinite(new Date(at).getTime())) throw Error('Thiếu thời điểm chốt dữ liệu.');
    if (product) {
        if (!source || !clean(product.sku) || !clean(product.name)) throw Error('Thiếu ảnh gốc hoặc mã/tên sản phẩm.');
        if (!Number.isFinite(product.price) || product.price <= 0) throw Error('Chưa có giá sản phẩm đã chốt từ POS.');
        return null;
    }
    const rows = ['9999', '980', '610'].map(code => (prices || []).filter(r => r.code === code));
    if (rows.some(matches => matches.length !== 1)) throw Error('Bảng giá cần đúng một dòng 9999/980/610.');
    for (const [r] of rows) if (![r.buy, r.sell].every(n => Number.isFinite(n) && n > 0) || !['đồng/chỉ', 'đ/chỉ'].includes(r.unit)) throw Error('Bảng giá cần số POS hợp lệ, đơn vị đồng/chỉ; không tự quy đổi.');
    return rows.map(matches => matches[0]);
}

function buildLuxuryCardHtml({ company, product, rows, dateStr, qrFile, photoFile, logoFile, index, preview, page = 0, editorial }) {
    const fontReg = fileUrl(path.join(__dirname, 'card-assets/BeVietnamPro-Regular.ttf'));
    const fontBold = fileUrl(path.join(__dirname, 'card-assets/BeVietnamPro-Bold.ttf'));
    const shopName = clean(company.name || 'TIỆM VÀNG KIM BẢO LÂM').toUpperCase();
    const shopAddr = clean(company.address || '59/1 Nguyễn Thị Tươi, P. Tân Đông Hiệp, TP. Hồ Chí Minh');
    const shopPhone = clean(company.phone || '0899 979 797');
    const isProduct = Boolean(product);
    const totalSteps = editorial?.total || 2;
    const step = editorial ? editorial.index + 1 : isProduct ? page + 1 : (index % 2) + 1;
    const dots = Array.from({ length: totalSteps }, (_, i) =>
        `<span class="dot ${i + 1 === step ? 'active' : i + 1 < step ? 'done' : ''}"></span>`
    ).join('');

    let kicker = 'BẢN TIN BẢNG GIÁ TỰ ĐỘNG · 08:00 & 16:00';
    let badge = index === 0 ? 'BẢNG GIÁ VÀNG HÔM NAY · TÂN ĐÔNG HIỆP' : 'THAM CHIẾU QUỐC TẾ & TIỆN ÍCH KHÁCH HÀNG';
    let headline = index === 0 ? 'GIÁ VÀNG KIM BẢO LÂM HÔM NAY' : 'THEO DÕI GIÁ LIVE & CÀI WIDGET IPHONE';
    let sub = index === 0 ? 'Đồng bộ trực tiếp từ hệ thống POS tại 59/1 Nguyễn Thị Tươi' : 'Quét mã QR xem giá vàng cập nhật từng phút ngay trên điện thoại';
    let ctaStrip = index === 0 ? 'NIÊM YẾT MINH BẠCH · XÁC NHẬN GIÁ TRỰC TIẾP TẠI QUẦY' : 'MỞ CỬA 07:00 – 21:00 TẤT CẢ CÁC NGÀY · ĐỔI BÙ RÕ RÀNG';
    let stageHtml = '';

    if (editorial) {
        kicker = 'BẢN TIN THỊ TRƯỜNG VÀNG TỰ ĐỘNG';badge = 'TIÊU ĐIỂM THỊ TRƯỜNG VÀNG';
        headline = clean(editorial.title);sub = clean(editorial.sub);stageHtml = editorial.stage;
        ctaStrip = 'TIN CÓ NGUỒN & THỜI ĐIỂM RÕ RÀNG · KHÔNG TƯ VẤN ĐẦU TƯ';
    } else if (isProduct) {
        const purity = clean(product.purity || '610').replace(/^9999$/, '999.9');
        const netChiNum = product.posDetails?.netWeightChi !== null && product.posDetails?.netWeightChi !== undefined && Number.isFinite(Number(product.posDetails.netWeightChi))
            ? Number(product.posDetails.netWeightChi)
            : (Number.isFinite(Number(product.weight)) && Number(product.weight) > 0 ? Number(product.weight) / 3.75 : null);
        const weightLabel = netChiNum !== null
            ? new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(netChiNum) + ' chỉ'
            : 'Xác nhận tại tiệm';
        const wageLabel = Number.isFinite(Number(product.posWorkmanship)) && product.posWorkmanship !== null && product.posWorkmanship !== undefined && Number(product.posWorkmanship) >= 0
            ? money(product.posWorkmanship)
            : 'Theo tem POS';

        kicker = 'BỘ SƯU TẬP TRANG SỨC THẬT TẠI TIỆM';
        badge = preview ? 'BẢN XEM TRƯỚC · CHỜ ĐỐI CHIẾU ẢNH / SKU' : 'MẪU MỚI TỪ KHO POS · ẢNH THẬT 100%';
        headline = clean(product.name).toUpperCase();
        sub = 'Ảnh chụp thật tại Tiệm Vàng Kim Bảo Lâm — thông số khớp tem POS';
        ctaStrip = 'ẢNH THẬT TỪ KHO POS · KHÔNG VẼ LẠI SẢN PHẨM · ĐỦ TEM TCCS';
        stageHtml = `
          <div class="prod-hero-box">
            <div class="prod-photo-stage">
              <img src="${fileUrl(photoFile)}" alt="${escHtml(product.name)}" />
              <span class="prod-sku-pill">MÃ SP: ${escHtml(clean(product.sku))}</span>
              <span class="prod-tccs-pill">TCCS 01:2026/KBL</span>
            </div>
            <div class="prod-chips">
              <div class="p-chip"><span>Tuổi vàng</span><strong>Vàng ${escHtml(purity)}</strong></div>
              <div class="p-chip"><span>Vàng ròng</span><strong>${escHtml(weightLabel)}</strong></div>
              <div class="p-chip"><span>Tiền công</span><strong>${escHtml(wageLabel)}</strong></div>
            </div>
            <div class="prod-price-bar">
              <div>
                <span>GIÁ THAM KHẢO · ${escHtml(dateStr)}</span>
                <strong>${escHtml(money(product.price))}</strong>
              </div>
              <div class="mini-qr"><img src="${fileUrl(qrFile)}" alt="QR" /></div>
            </div>
          </div>`;
        if (page === 1) {
            badge = 'THÔNG SỐ TÁCH ĐÁ MINH BẠCH & QR GIỮ MẪU';headline = 'CHI TIẾT TEM & GIỮ MẪU NHANH QUA QR';
            sub = 'Tách rõ Tổng KL Tịnh – KL Hột/Đá – KL Vàng ròng theo đúng tem POS';
            ctaStrip = 'GIỮ MẪU MIỄN PHÍ · THỬ TRANG SỨC ONLINE · ĐỔI BÙ MINH BẠCH';
            const weight = key => {const v=product.posDetails?.[key];return v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0?new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(Number(v))+' chỉ':'Xác nhận tại tiệm';};
            const facts=[['Mã sản phẩm',clean(product.sku)],['Hàm lượng vàng','Vàng '+purity],['Tổng trọng lượng',weight('grossWeightChi')],['Trọng lượng hột/đá',weight('stoneWeightChi')],['KL Vàng ròng tính tiền',weightLabel]];
            stageHtml=`<div class="lux-card detail-grid"><div class="detail-photo"><img src="${fileUrl(photoFile)}" alt="${escHtml(product.name)}" /></div><div>${facts.map(([k,v],i)=>`<div class="detail-row ${i===4?'net':''}"><span>${escHtml(k)}</span><b>${escHtml(v)}</b></div>`).join('')}</div></div><div class="qr-cta"><div class="qr-frame"><img src="${fileUrl(qrFile)}" alt="QR sản phẩm" /></div><div class="qr-info"><span>QUÉT MÃ XEM TRANG SẢN PHẨM & GIỮ MẪU</span><h3>${escHtml(product.name)}</h3><p>Giá tham khảo: <b>${escHtml(money(product.price))}</b><br/>Hỏi mẫu / đặt giữ ngay qua Zalo ${escHtml(shopPhone)}.</p></div></div>`;
        }
    } else if (index === 0) {
        const [p9999, p980, p610] = rows;
        stageHtml = `
          <div class="lux-card burgundy-glow">
            <div class="gp-head">
              <span class="gp-unit">ĐƠN VỊ: VNĐ / CHỈ (3,75g)</span>
              <span class="gp-time">Chốt lúc: ${escHtml(dateStr)}</span>
            </div>
            <div class="gp-cols"><span>Loại vàng</span><span>Mua vào</span><span>Bán ra</span></div>
            <div class="gp-row first">
              <div class="gp-name"><b>Vàng 24K (999.9)</b><small>Vàng nhẫn trơn 99,99%</small></div>
              <div class="gp-buy">${escHtml(money(p9999.buy))}</div>
              <div class="gp-sell">${escHtml(money(p9999.sell))}</div>
            </div>
            <div class="gp-row">
              <div class="gp-name"><b>Vàng 980</b><small>Vàng trang sức 98,0%</small></div>
              <div class="gp-buy">${escHtml(money(p980.buy))}</div>
              <div class="gp-sell">${escHtml(money(p980.sell))}</div>
            </div>
            <div class="gp-row">
              <div class="gp-name"><b>Vàng Tây (610)</b><small>Trang sức mẫu mới 61,0%</small></div>
              <div class="gp-buy">${escHtml(money(p610.buy))}</div>
              <div class="gp-sell">${escHtml(money(p610.sell))}</div>
            </div>
          </div>
          <div class="gp-note-grid">
            <div class="gp-note-box">
              <b>✦ Công thức tính trang sức</b>
              <span>KL Vàng ròng × Giá bán ra + Tiền công niêm yết trên tem</span>
            </div>
            <div class="gp-note-box">
              <b>✦ Cầm đồ minh bạch</b>
              <span>Lãi/phí theo phiếu · Quét QR tự tra cứu phiếu cầm</span>
            </div>
          </div>`;
    } else {
        const [p9999, p980, p610] = rows;
        stageHtml = `
          <div class="world-grid">
            <div class="world-box">
              <span>MỐC GIÁ ĐÃ CHỐT · ${escHtml(dateStr)}</span>
              <strong>${escHtml(money(p9999.sell))}</strong>
              <p>Vàng 999.9 bán ra · 980: <b>${escHtml(money(p980.sell))}</b> · 610: <b>${escHtml(money(p610.sell))}</b></p>
            </div>
            <div class="world-box">
              <span>LỊCH SỬ &amp; THAM CHIẾU</span>
              <strong>TÂN ĐÔNG HIỆP</strong>
              <p>Xem biểu đồ biến động giá theo ngày/tuần và quy đổi vàng thế giới trên website.</p>
            </div>
          </div>
          <div class="commit-list">
            <div class="commit-item"><b>Cân Đúng Ly</b><span>Cân tiểu ly kiểm định ngay trước mặt khách</span></div>
            <div class="commit-item"><b>Chuẩn TCCS</b><span>Tem in đủ hàm lượng, KL Tịnh – KL Đá – KL Vàng</span></div>
            <div class="commit-item"><b>Đổi Bù Nhanh</b><span>POS tính chuẩn công thức, in đối chiếu rõ ràng</span></div>
          </div>
          <div class="qr-cta burgundy-glow">
            <div class="qr-frame"><img src="${fileUrl(qrFile)}" alt="QR Bảng giá" /></div>
            <div class="qr-info">
              <span>QUÉT MÃ QR MIỄN PHÍ · ĐỒNG BỘ POS</span>
              <h3>XEM GIÁ LIVE &amp; CÀI WIDGET IPHONE</h3>
              <p>Truy cập <strong>tiemvangkimbaolam.id.vn/bang-gia</strong> hoặc cài Widget xem giá ngay ngoài màn hình chính iPhone.</p>
            </div>
          </div>`;
    }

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
  .ornament-border {
    position: absolute; inset: 24px; border-radius: 34px;
    border: 3px solid rgba(198, 146, 52, 0.55);
    box-shadow: inset 0 0 0 8px rgba(198, 146, 52, 0.10); pointer-events: none;
  }
  .header {
    position: absolute; top: 52px; left: 56px; right: 56px; height: 174px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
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
  .scene-badge {
    display: inline-flex; align-items: center; gap: 10px;
    background: linear-gradient(135deg, #6E1822, #4E0F17); color: #FCE2A8;
    font-size: 20px; font-weight: 700; padding: 9px 22px; border-radius: 999px;
    letter-spacing: 0.8px; border: 2px solid #D9AC5B;
  }
  .scene-counter { font-size: 21px; font-weight: 700; color: #8A5A19; }
  .headline-wrap { position: absolute; top: 266px; left: 56px; right: 56px; text-align: center; }
  .headline-wrap h1 { font-size: 44px; line-height: 1.18; font-weight: 700; color: #5E131C; letter-spacing: -0.4px; }
  .headline-wrap p { font-size: 23px; line-height: 1.38; color: #543A2C; margin-top: 8px; }
  .stage {
    position: absolute; top: 414px; left: 52px; right: 52px; height: 862px;
    display: flex; flex-direction: column; justify-content: center; gap: 18px;
  }
  .footer-strip {
    position: absolute; left: 52px; right: 52px; top: 1524px;
    background: rgba(255, 252, 245, 0.90); border: 2px solid #D8B46C; border-radius: 20px;
    padding: 17px 22px; text-align: center; font-size: 19.5px; font-weight: 700; color: #6E1822;
  }
  .footer-brand {
    position: absolute; left: 52px; right: 52px; bottom: 52px; height: 160px;
    background: linear-gradient(135deg, #6E1822 0%, #4A0E16 100%);
    border: 2.5px solid #DDA94E; border-radius: 24px; padding: 22px 30px; color: #FFF8EB;
    display: flex; align-items: center; justify-content: space-between;
  }
  .fb-left strong { display: block; font-size: 25px; color: #FDE3A7; margin-bottom: 6px; white-space: nowrap; }
  .fb-left span { display: block; font-size: 19px; opacity: 0.94; }
  .fb-right { text-align: right; }
  .fb-right .hotline { font-size: 32px; font-weight: 700; color: #FFE19C; }
  .fb-right .site { font-size: 20px; color: #F5D798; margin-top: 4px; }
  .lux-card {
    background: #FFFDF9; border: 3px solid #D5A349; border-radius: 28px; padding: 24px 26px;
    box-shadow: 0 20px 44px rgba(90, 20, 28, 0.11);
  }
  .burgundy-glow { box-shadow: 0 24px 52px rgba(110, 24, 34, 0.17), 0 0 0 2px rgba(217, 172, 91, 0.55); }
  .gp-head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 16px; border-bottom: 2px solid #EFE0C4; margin-bottom: 16px; }
  .gp-unit { background: #6E1822; color: #FCE2A8; font-size: 19px; font-weight: 700; padding: 7px 18px; border-radius: 999px; }
  .gp-time { font-size: 20px; font-weight: 700; color: #8A5610; }
  .gp-cols { display: grid; grid-template-columns: 1.18fr 1fr 1fr; padding: 0 18px 10px; font-size: 19px; font-weight: 700; color: #6E513F; text-transform: uppercase; }
  .gp-cols span:nth-child(2), .gp-cols span:nth-child(3) { text-align: right; }
  .gp-cols span:nth-child(3) { color: #7A1822; }
  .gp-row { display: grid; grid-template-columns: 1.18fr 1fr 1fr; align-items: center; background: #FFFBF2; border: 2px solid #E5C78E; border-radius: 20px; padding: 24px 20px; margin-bottom: 14px; }
  .gp-row.first { background: linear-gradient(135deg, #FFF3D6, #FBE6B8); border-color: #C58A24; }
  .gp-row:last-child { margin-bottom: 0; }
  .gp-name b { display: block; font-size: 28px; color: #2B1610; }
  .gp-name small { display: block; font-size: 17px; color: #7C5A3C; margin-top: 3px; }
  .gp-buy { text-align: right; font-size: 33px; font-weight: 700; color: #1A3A52; font-variant-numeric: tabular-nums; }
  .gp-sell { text-align: right; font-size: 35px; font-weight: 700; color: #7A1822; font-variant-numeric: tabular-nums; }
  .gp-note-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .gp-note-box { background: #FFFDF8; border: 2.5px solid #DEC087; border-radius: 20px; padding: 18px 20px; }
  .gp-note-box b { display: block; font-size: 19px; color: #6E1822; margin-bottom: 5px; }
  .gp-note-box span { display: block; font-size: 18px; color: #4A3326; line-height: 1.4; }
  .world-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .world-box { background: linear-gradient(135deg, #FFFDF8, #FBF2E0); border: 2.5px solid #D9B368; border-radius: 24px; padding: 24px; }
  .world-box span { display: block; font-size: 16.5px; font-weight: 700; color: #8A5A19; }
  .world-box strong { display: block; font-size: 34px; color: #5E131C; margin: 10px 0 8px; font-variant-numeric: tabular-nums; }
  .world-box p { font-size: 18px; color: #4E372A; line-height: 1.44; }
  .commit-list { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .commit-item { background: #FFFDF9; border: 2px solid #E1C284; border-radius: 20px; padding: 18px 16px; text-align: center; }
  .commit-item b { display: block; font-size: 21px; color: #6E1822; margin-bottom: 6px; }
  .commit-item span { font-size: 17.5px; color: #4C3426; line-height: 1.35; }
  .qr-cta { background: linear-gradient(135deg, #FFF6DF, #FBE7B9); border: 3px solid #C68E29; border-radius: 26px; padding: 22px 26px; display: flex; align-items: center; gap: 24px; }
  .qr-frame { width: 170px; height: 170px; background: #FFFDF8; padding: 10px; border: 3px solid #6E1822; border-radius: 20px; flex-shrink: 0; }
  .qr-frame img { width: 100%; height: 100%; display: block; }
  .qr-info span { display: block; font-size: 17px; font-weight: 700; color: #8A5610; }
  .qr-info h3 { font-size: 30px; color: #6E1822; margin: 6px 0 8px; line-height: 1.2; }
  .qr-info p { font-size: 20px; color: #4A3224; line-height: 1.42; }
  .prod-hero-box { background: #FFFDF9; border: 3px solid #D5A349; border-radius: 28px; padding: 18px; box-shadow: 0 22px 48px rgba(96, 22, 30, 0.14); display: flex; flex-direction: column; gap: 15px; }
  .prod-photo-stage {
    width: 100%; height: 530px;
    background: radial-gradient(circle at 50% 48%, #6B1622 0%, #3E0B12 64%, #260509 100%);
    border-radius: 22px; border: 2.5px solid #D5A349; overflow: hidden; position: relative;
    display: flex; align-items: center; justify-content: center; padding: 14px;
  }
  .prod-photo-stage img { height: 100%; width: auto; max-width: 100%; object-fit: contain; display: block; border-radius: 14px; box-shadow: 0 18px 44px rgba(0,0,0,0.48), 0 0 0 2px rgba(235,196,114,0.65); }
  .prod-sku-pill { position: absolute; top: 14px; left: 14px; background: rgba(78, 15, 23, 0.92); color: #FCE2A8; border: 1.5px solid #E5B95E; padding: 7px 18px; border-radius: 999px; font-size: 18px; font-weight: 700; }
  .prod-tccs-pill { position: absolute; top: 14px; right: 14px; background: rgba(255, 251, 240, 0.95); color: #6E1822; border: 1.5px solid #C89336; padding: 7px 16px; border-radius: 999px; font-size: 17px; font-weight: 700; }
  .prod-chips { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .p-chip { background: #FBF3E2; border: 1.5px solid #DFBE7D; border-radius: 16px; padding: 12px 14px; text-align: center; }
  .p-chip span { display: block; font-size: 16px; color: #6B4D3A; }
  .p-chip strong { display: block; font-size: 24px; color: #5E131C; margin-top: 3px; }
  .prod-price-bar { background: linear-gradient(135deg, #7A1822, #4E0F17); border: 2.5px solid #E5B95E; border-radius: 20px; padding: 14px 22px; color: #FFF8EB; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .prod-price-bar span { display: block; font-size: 17px; font-weight: 700; color: #FCE2A8; margin-bottom: 4px; }
  .prod-price-bar strong { display: block; font-size: 40px; font-weight: 700; color: #FFFFFF; font-variant-numeric: tabular-nums; }
  .mini-qr { width: 92px; height: 92px; background: #FFFDF8; padding: 5px; border-radius: 12px; border: 2px solid #E5B95E; flex-shrink: 0; }
  .mini-qr img { width: 100%; height: 100%; display: block; }
.detail-grid{display:grid;grid-template-columns:270px 1fr;gap:22px;align-items:center}.detail-photo{height:270px;border:3px solid #d5a349;border-radius:22px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#fff8e8}.detail-photo img{width:100%;height:100%;object-fit:contain}.detail-row{display:flex;justify-content:space-between;gap:14px;background:#fbf3e2;border-radius:16px;padding:14px 18px;margin-bottom:10px;font-size:21px;min-height:54px}.detail-row b{color:#6e1822;white-space:nowrap}.detail-row.net{border:2px solid #d5a349;background:#fff3d6}.headline-wrap h1{font-size:${headline.length>80?36:44}px}
</style></head><body>
  <div class="ornament-border"></div>
  <div class="header">
    <div class="brand-row">
      <div class="brand-left">
        ${logoFile ? `<img class="brand-logo" src="${fileUrl(logoFile)}" alt="KBL" />` : ''}
        <div class="brand-meta">
          <span>${escHtml(kicker)}</span>
          <strong>${escHtml(shopName)}</strong>
        </div>
      </div>
      ${totalSteps > 1 ? `<div class="step-dots">${dots}</div>` : ''}
    </div>
    <div class="badge-row">
      <div class="scene-badge">✦ ${escHtml(badge)}</div>
      ${totalSteps > 1 ? `<div class="scene-counter">${step} / ${totalSteps}</div>` : ''}
    </div>
  </div>
  <div class="headline-wrap">
    <h1>${escHtml(headline)}</h1>
    <p>${escHtml(sub)}</p>
  </div>
  <div class="stage">${stageHtml}</div>
  <div class="footer-strip">${escHtml(ctaStrip)}</div>
  <div class="footer-brand">
    <div class="fb-left">
      <strong>${escHtml(shopName)} · TÂN ĐÔNG HIỆP</strong>
      <span>${escHtml(shopAddr)}</span>
    </div>
    <div class="fb-right">
      <div class="hotline">${escHtml(shopPhone)}</div>
      <div class="site">tiemvangkimbaolam.id.vn</div>
    </div>
  </div>
</body></html>`;
}

async function card({ dir, ffmpeg, company = {}, product, prices, at, source, index = 0, preview = false, page = 0 }) {
    ({ company, product, prices } = structuredClone({ company, product, prices }));
    const rows = validate({ product, prices, at, source });
    if (!Number.isSafeInteger(index) || index < 0 || index > 10) throw Error('Chỉ số mẫu không hợp lệ.');
    fs.mkdirSync(dir, { recursive: true }); copyFonts(dir);
    const prefix = 'card-' + index + (product && page ? '-detail' : '');
    const dateStr = new Date(at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hour12: false });
    const url = product ? 'https://tiemvangkimbaolam.id.vn/vi/san-pham/' + encodeURIComponent(product.sku) : 'https://tiemvangkimbaolam.id.vn/bang-gia';
    const qrFile = path.join(dir, prefix + '-qr.png');
    await qr.toFile(qrFile, url, { width: 220, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#5C121B', light: '#FFFDF8' } });

    const file = path.join(dir, prefix + '.jpg');
    const chrome = findChrome();if(!chrome)throw Error('Mẫu mới cần Chrome/Edge đã cài; giữ nguyên lượt để kiểm tra.');
    if (chrome) {
        const htmlFile = path.join(dir, prefix + '.html');
        const pngFile = path.join(dir, prefix + '.png');
        const photoFile = source ? path.resolve(dir, source) : null;
        fs.writeFileSync(htmlFile, require('./luxury-layout.cjs').decorate(buildLuxuryCardHtml({ company, product, rows, dateStr, qrFile, photoFile, logoFile: findLogo(), index, preview, page })), 'utf8');
        await run(chrome, [
            '--headless=new', '--disable-gpu', '--hide-scrollbars',
            '--force-device-scale-factor=1', '--window-size=1080,1920',
            '--screenshot=' + pngFile, fileUrl(htmlFile)
        ], dir);
        await run(ffmpeg, ['-y', '-nostdin', '-i', path.basename(pngFile), '-frames:v', '1', '-q:v', '2', path.basename(file)], dir);
        try { fs.rmSync(pngFile, { force: true }); } catch {}
    } else {
        // Fallback FFmpeg drawtext renderer if Chrome is not installed
        const text = (name, value) => { const f = prefix + '-' + name + '.txt'; fs.writeFileSync(path.join(dir, f), String(value), 'utf8'); return f; };
        const draw = (name, value, x, y, size, color = THEME.ink, font = 'regular') => `drawtext=fontfile=kbl-${font}.ttf:textfile='${text(name, value)}':expansion=none:x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}:line_spacing=10`;
        const box = (x, y, w, h, color, t = 'fill') => `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${color}:t=${t}`;
        const filters = ['[0:v]null[base]']; let label = '[base]';
        const add = f => { const next = '[v' + filters.length + ']'; filters.push(label + f + next); label = next; };
        const inputs = ['-f', 'lavfi', '-i', 'color=c=' + THEME.paper + ':s=1080x1920'];
        let qrInput = 1;
        if (product) { inputs.push('-i', source); qrInput = 2; }
        inputs.push('-i', path.basename(qrFile));
        add(box(26, 26, 1028, 1868, THEME.line, '2'));
        add(box(27, 27, 1026, 170, THEME.peach));
        add(draw('brand', lines(company.name || 'TIỆM VÀNG KIM BẢO LÂM', 35, 1), 60, 72, 43, THEME.copper, 'bold'));
        if (product) {
            filters.push('[1:v]scale=916:640:force_original_aspect_ratio=decrease,pad=952:680:(ow-iw)/2:(oh-ih)/2:0x3e0b12[photo]');
            const next = '[productbase]'; filters.push(label + '[photo]overlay=64:246' + next); label = next;
            add(draw('name', lines(product.name, 35, 2), 64, 960, 38, THEME.ink, 'bold'));
            add(draw('price', money(product.price), 64, 1100, 44, THEME.copper, 'bold'));
        } else {
            add(draw('title', 'BẢNG GIÁ VÀNG HÔM NAY', 64, 240, 50, THEME.copper, 'bold'));
            rows.forEach((r, i) => {
                const y = 440 + i * 180;
                add(box(62, y, 956, 150, i % 2 ? THEME.paper : THEME.peach));
                add(draw('gold-' + i, r.code === '9999' ? '999.9' : r.code, 88, y + 50, 43, THEME.ink, 'bold'));
                add(draw('buy-' + i, money(r.buy), 350, y + 55, 34, THEME.ink, 'bold'));
                add(draw('sell-' + i, money(r.sell), 690, y + 55, 34, THEME.copper, 'bold'));
            });
        }
        filters.push(label + '[' + qrInput + ':v]overlay=820:1660[out]');
        await run(ffmpeg, ['-y', '-nostdin', '-threads', '1', '-filter_complex_threads', '1', ...inputs, '-filter_complex', filters.join(';'), '-map', '[out]', '-frames:v', '1', '-q:v', '2', path.basename(file)], dir);
    }

    fs.writeFileSync(path.join(dir, prefix + '-layout.json'), JSON.stringify({ themeVersion: THEME_VERSION, width: 1080, height: 1920, snapshotAt: at, sku: product?.sku || null, price: product?.price ?? null, prices: rows, sourceHash: source ? crypto.createHash('sha256').update(fs.readFileSync(path.resolve(dir, source))).digest('hex') : null, url }));
    return file;
}

async function createGoldImages({ job, lease, bridge, config, workDir }) {
    job = structuredClone(job);
    const tools = require('./render.cjs').toolsFor(config), story = job.context.story;
    if (story?.kind !== 'gold' || !story.priceSnapshot) throw Error('Chỉ dựng thẻ giá từ bản chụp đã chốt.');
    const hash = crypto.createHash('sha256').update(JSON.stringify({ snapshot: story.priceSnapshot, company: job.context.company, version: THEME_VERSION })).digest('hex');
    const dir = path.join(workDir, job.storyId, hash); fs.mkdirSync(dir, { recursive: true }); const rows = [];
    for (let i = 0; i < 2; i++) {
        const file = await card({ dir, ffmpeg: tools.ffmpeg, company: job.context.company, prices: story.priceSnapshot.rows, at: story.editionAt, index: i });
        const v = await bridge.request('/api/worker/assets?storyId=' + job.storyId + '&purpose=news-image', 'POST', fs.readFileSync(file), { 'Content-Type': 'image/jpeg', 'x-kbl-job-id': job.id, 'x-kbl-job-lease': lease });
        rows.push({ assetId: v.assetId, caption: 'Bảng giá cửa hàng tại mốc ' + story.editionAt });
    }
    return { rows };
}

async function newsPoster({ dir, ffmpeg, source, index, illustration = true }) {
    const font = process.platform === 'win32' ? "fontfile='C\\:/Windows/Fonts/arial.ttf'" : 'font=DejaVu Sans', file = 'news-poster-' + index + '.jpg';
    fs.writeFileSync(path.join(dir, 'news-ai-label.txt'), 'Ảnh minh họa AI - không phải ảnh sự kiện thực tế', 'utf8');
    await run(ffmpeg, ['-y', '-nostdin', '-threads', '1', '-i', source, '-vf', "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:0xfffdf7" + (illustration ? ',drawtext=' + font + ":textfile=news-ai-label.txt:expansion=none:x=30:y=h-45:fontsize=23:fontcolor=black:box=1:boxcolor=white@0.85" : ''), '-frames:v', '1', '-q:v', '2', file], dir);
    return path.join(dir, file);
}

module.exports = { card, createGoldImages, newsPoster, THEME_VERSION, THEME, buildLuxuryCardHtml, findChrome, findLogo };
