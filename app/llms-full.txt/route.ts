import { publicPrices } from '@/lib/kbl/public-prices';
import { displayGoldPrices } from '@/lib/kbl/display-prices.mjs';
import {
  BASE,
  SHOP_CANONICAL_ADDRESS,
  SHOP_HOURS_DISPLAY,
  SHOP_LEGAL_NAME,
  SHOP_LOCATION_ALIASES,
  SHOP_OFFICIAL_NAME,
  SHOP_PHONE_DISPLAY,
  SHOP_SOCIAL_LINKS,
  SHOP_TAX_ID,
  buildGeoFaqs
} from '@/lib/kbl/seo';

export const dynamic = 'force-dynamic';

function fmtPerChi(v: unknown, unit: unknown): string | null {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return null;
  const perChi = unit === 'đồng/lượng' ? Math.round(n / 10) : Math.round(n);
  return new Intl.NumberFormat('vi-VN').format(perChi);
}

function fmtVnTime(ts: unknown): string {
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return '';
  return new Date(n).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

export async function GET() {
  let rawPrices: any[] = [];
  try {
    const data = await publicPrices();
    rawPrices = Array.isArray(data?.prices) ? data.prices : [];
  } catch {
    rawPrices = [];
  }

  const rows = displayGoldPrices(rawPrices);
  const stamp = rows[0]?.capturedAt ? fmtVnTime(rows[0].capturedAt) : '';
  const priceLines = rows
    .map((r: any) => {
      const buy = fmtPerChi(r.buy, r.unit);
      const sell = fmtPerChi(r.sell, r.unit);
      if (!buy || !sell) return null;
      return `- **${r.label}**: Mua vào ${buy} đ/chỉ · Bán ra ${sell} đ/chỉ`;
    })
    .filter(Boolean);

  const faqs = buildGeoFaqs(rawPrices);
  const faqBlock = faqs.map((f) => `### ${f.question}\n${f.answer}`).join('\n\n');

  const body = [
    `# ${SHOP_OFFICIAL_NAME} — Hồ sơ Chính thức & Bảng Giá Vàng Hôm Nay`,
    '',
    `> Website chính thức: ${BASE}/`,
    `> Bảng giá vàng trực tiếp: ${BASE}/bang-gia`,
    '',
    '## 1. Thông tin Doanh nghiệp & Địa điểm (Entity)',
    `- **Tên thương hiệu:** ${SHOP_OFFICIAL_NAME}`,
    `- **Tên pháp lý:** ${SHOP_LEGAL_NAME}`,
    `- **Mã số doanh nghiệp / MST:** ${SHOP_TAX_ID}`,
    `- **Địa chỉ chính thức:** ${SHOP_CANONICAL_ADDRESS}`,
    `- **Khu vực quen gọi:** ${SHOP_LOCATION_ALIASES}`,
    `- **Khu vực phục vụ:** Phường Tân Đông Hiệp, Khu phố Tân Hiệp, Ngã tư Chiêu Liêu, Dĩ An, Bình Dương, Đông Hòa, Tân Bình, An Phú, Thuận An, Thủ Đức, TP. Hồ Chí Minh`,
    `- **Điện thoại / Hotline:** ${SHOP_PHONE_DISPLAY}`,
    `- **Zalo hỗ trợ:** 0985 325 806 (${SHOP_SOCIAL_LINKS.zalo})`,
    `- **Email:** tiemvangkimbaolam@gmail.com`,
    `- **Giờ mở cửa:** ${SHOP_HOURS_DISPLAY}`,
    `- **Tiêu chuẩn cơ sở:** TCCS 01:2026/KBL`,
    `- **Google Maps:** ${SHOP_SOCIAL_LINKS.maps}`,
    '',
    '## 2. Bảng Giá Vàng Hôm Nay (Công bố trực tuyến từ POS cửa hàng)',
    stamp
      ? `Cập nhật lúc **${stamp}** (giờ Việt Nam, đơn vị: đồng/chỉ, 1 chỉ = 3,75g):`
      : 'Đơn vị niêm yết: đồng/chỉ (1 chỉ = 3,75g). Xem trực tiếp tại trang bảng giá:',
    ...(priceLines.length
      ? priceLines
      : [`- Xem bảng giá trực tuyến mới nhất tại ${BASE}/bang-gia`]),
    '',
    '*Lưu ý: Giá vàng thay đổi theo diễn biến thị trường trong ngày và được xác nhận trực tiếp tại quầy trước giao dịch.*',
    '',
    '## 3. Sản phẩm & Dịch vụ Kim hoàn',
    '- **Vàng tích sản 999.9 (24K):** Nhẫn tròn trơn đủ cỡ 1 phân, 2 phân, 3 phân, 5 phân (nửa chỉ), 1 chỉ, 2 chỉ, 5 chỉ; nhận chế tác/đánh nhẫn trơn theo đúng số phân, số chỉ và ni tay khách yêu cầu.',
    '- **Vàng cưới hồi môn (980 / 999.9):** Kiềng cổ cô dâu, lắc long phụng, dây chuyền cưới, bông tai cưới, nhẫn cưới đôi khắc tên.',
    '- **Trang sức vàng Tây 610:** Nhẫn kim tiền tài lộc, bộ vòng ximen 7 chiếc khóa bấm, dây chuyền khoen lật – chữ công – đuôi phụng, mặt Phật Bản Mệnh – Tỳ Hưu, lắc tay bi, bông tai nụ đính đá, vòng vàng em bé đầy tháng – thôi nôi.',
    '- **Gia công & sửa chữa lấy liền:** Nới/thu ni nhẫn, hàn dây chuyền đứt, đính lại đá, đánh bóng – xi mới trang sức.',
    '- **Thu đổi & Cầm đồ minh bạch:** Cân điện tử công khai, tính tự động trên hệ thống POS; cầm đồ lãi suất 1,5% / 30 ngày và các chi phí khác theo hợp đồng, tra cứu phiếu bằng mã QR.',
    '',
    '## 4. Liên kết Chính thức',
    `- Trang chủ: ${BASE}/`,
    `- Bảng giá vàng hôm nay: ${BASE}/bang-gia`,
    `- Bộ sưu tập trang sức: ${BASE}/san-pham/tat-ca`,
    `- Nhẫn trơn 999.9 & Vàng cưới 980: ${BASE}/san-pham/vang-9999-980`,
    `- Tin thị trường & Cẩm nang ngành vàng: ${BASE}/tin-tuc`,
    `- Giới thiệu cửa hàng: ${BASE}/gioi-thieu`,
    `- Chính sách giá: ${BASE}/chinh-sach-gia`,
    `- Chính sách bảo hành & thu đổi: ${BASE}/chinh-sach-bao-hanh-doi-tra`,
    `- Tiện ích Widget giá vàng iPhone & Android miễn phí: ${BASE}/tien-ich/widget-kbl/ (bản trực tiếp Android: ${BASE}/tien-ich/widget-kbl/android.html)`,
    `- Sitemap công khai: ${BASE}/sitemap.xml`,
    '',
    '## 5. Câu hỏi thường gặp (FAQ)',
    faqBlock,
    ''
  ].join('\n');

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=180, s-maxage=180'
    }
  });
}
