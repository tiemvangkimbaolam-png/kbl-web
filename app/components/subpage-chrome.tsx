import './reference-home/home.css';
import { SHOP_CANONICAL_ADDRESS, SHOP_HOURS_DISPLAY, SHOP_SOCIAL_LINKS } from '@/lib/kbl/seo';

export function SubpageHeader() {
  return (
    <div className="kbl-home kbl-subpage-header-wrap">
      <header className="home-header">
        <div className="home-wrap home-header-inner">
          <a href="/" className="home-brand" aria-label="Kim Bảo Lâm · Vàng & trang sức · Trang chủ">
            <img src="/kbl-logo.png" width="48" height="48" alt="" />
            <span>
              <strong>KIM BẢO LÂM</strong>
              <small>Vàng &amp; trang sức</small>
            </span>
          </a>
          <nav className="home-nav" aria-label="Điều hướng chính">
            <a href="/#prices">Giá vàng</a>
            <a href="/#products">Trang sức</a>
            <a href="/#services">Dịch vụ</a>
            <a href="/#faq">Câu hỏi</a>
            <a href="/#contact">Liên hệ</a>
            <a href="/tin-tuc">Tin thị trường</a>
          </nav>
          <div className="home-header-actions">
            <a className="home-account" href="/dang-nhap?return=%2F">Tài khoản</a>
            <a href="/" className="home-sub-home-link">Trang chủ ↗</a>
          </div>
        </div>
      </header>
    </div>
  );
}

export function SubpageFooter() {
  const phone = '0899 979 797';
  const address = SHOP_CANONICAL_ADDRESS;
  const hours = SHOP_HOURS_DISPLAY;
  const zalo = SHOP_SOCIAL_LINKS.zalo;
  return (
    <div className="kbl-home kbl-subpage-footer-wrap">
      <footer className="home-footer">
        <div className="home-wrap home-footer-grid">
          <div className="home-footer-brand">
            <a href="/" className="home-brand">
              <img src="/kbl-logo.png" alt="" width="48" height="48" loading="lazy" />
              <span>
                <strong>KIM BẢO LÂM</strong>
                <small>VÀNG CHUẨN · GIÁ MINH BẠCH</small>
              </span>
            </a>
            <p>
              Website chính thức giới thiệu sản phẩm, bảng giá vàng hôm nay tại Tân Đông Hiệp, tiện ích thử trang sức,
              tra cứu phiếu cầm và hỗ trợ khách hàng của Tiệm Vàng Kim Bảo Lâm.
            </p>
            <div className="home-footer-company">
              <strong>CÔNG TY TNHH VÀNG BẠC ĐÁ QUÝ KIM BẢO LÂM</strong>
              <span>Mã số doanh nghiệp / MST: 3703496362</span>
              <span>Đăng ký lần đầu: 14/07/2026</span>
              <span>Cơ quan đăng ký: Phòng Đăng ký kinh doanh - Sở Tài chính Thành phố Hồ Chí Minh</span>
              <span>Địa chỉ: {address}</span>
              <span>Giờ mở cửa: {hours}</span>
              <a href="tel:0899979797">Điện thoại: {phone}</a>
              <a href={zalo} target="_blank" rel="noreferrer">Zalo hỗ trợ: 0985325806</a>
              <a href="mailto:tiemvangkimbaolam@gmail.com">tiemvangkimbaolam@gmail.com</a>
            </div>
          </div>

          <nav aria-label="Khám phá">
            <strong>Khám phá</strong>
            <a href="/#products">Sản phẩm</a>
            <a href="/bang-gia">Bảng giá vàng</a>
            <a href="/tin-tuc">Tin thị trường &amp; Cẩm nang</a>
            <a href="/?thu-trang-suc=1">Thử trang sức online</a>
            <a href="/#guide">Đo size nhẫn</a>
            <a href="/tra-cuu">Tra cứu phiếu cầm</a>
            <a href="/tien-ich/widget-kbl/">Widget giá vàng iPhone &amp; Android</a>
            <a href="/thong-tin-doanh-nghiep.html">Thông tin doanh nghiệp</a>
          </nav>

          <nav aria-label="Dịch vụ khách hàng">
            <strong>Dịch vụ khách hàng</strong>
            <a href="/huong-dan-mua-hang.html">Hướng dẫn mua hàng</a>
            <a href="/hinh-thuc-ho-tro-truc-tuyen.html">Hỗ trợ trực tuyến</a>
            <a href="/chinh-sach-bao-hanh-doi-tra.html">Bảo hành / đổi trả</a>
            <a href="/chinh-sach-van-chuyen-giao-nhan.html">Vận chuyển / giao nhận</a>
            <a href="/quy-trinh-tiep-nhan-giai-quyet-khieu-nai.html">Tiếp nhận khiếu nại</a>
          </nav>

          <nav aria-label="Chính sách">
            <strong>Chính sách</strong>
            <a href="/chinh-sach-gia.html">Chính sách giá</a>
            <a href="/chinh-sach-bao-mat.html">Bảo mật thông tin cá nhân</a>
            <a href="/dieu-kien-han-che-cung-cap-hang-hoa-dich-vu.html">Điều kiện / hạn chế cung cấp</a>
            <a href="/chinh-sach-giao-hang-doi-tra-hoan-tien.html">Giao hàng · đổi trả · hoàn tiền</a>
            <a href="/chinh-sach-tri-an-khach-hang-than-thiet">Tri ân &amp; khách hàng thân thiết</a>
            <a href="/bo-chinh-sach.html"><strong>Xem toàn bộ chính sách</strong></a>
          </nav>

          <div className="home-footer-connect">
            <strong>Kết nối chính thức</strong>
            <div className="home-footer-social">
              <a href={SHOP_SOCIAL_LINKS.maps} aria-label="Google Maps Tiệm Vàng Kim Bảo Lâm" title="Google Maps" target="_blank" rel="noreferrer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              </a>
              <a href={SHOP_SOCIAL_LINKS.facebook} aria-label="Facebook Tiệm Vàng Kim Bảo Lâm" title="Facebook" target="_blank" rel="noreferrer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21h3.2Z"/></svg>
              </a>
              <a href={SHOP_SOCIAL_LINKS.tiktok} aria-label="TikTok @tiemvangkimbaolam" title="TikTok" target="_blank" rel="noreferrer">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.85.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1Z"/></svg>
              </a>
              <a href={SHOP_SOCIAL_LINKS.zalo} aria-label="Zalo Tiệm Vàng Kim Bảo Lâm" title="Zalo" target="_blank" rel="noreferrer">
                <span style={{ fontWeight: 800, fontSize: 16, lineHeight: 1 }}>Z</span>
              </a>
            </div>
            <div className="home-footer-social-links">
              <a href={SHOP_SOCIAL_LINKS.maps} target="_blank" rel="noreferrer">Google Maps ↗</a>
              <a href={SHOP_SOCIAL_LINKS.review} target="_blank" rel="noreferrer">Đánh giá 5★ ↗</a>
              <a href={SHOP_SOCIAL_LINKS.facebook} target="_blank" rel="noreferrer">Facebook ↗</a>
              <a href={SHOP_SOCIAL_LINKS.tiktok} target="_blank" rel="noreferrer">TikTok ↗</a>
              <a href={SHOP_SOCIAL_LINKS.zalo} target="_blank" rel="noreferrer">Zalo ↗</a>
            </div>
            <p>Nhận tư vấn, đặt lịch và chỉ đường nhanh qua các kênh chính thức của tiệm.</p>
            <div className="home-footer-cert">
              <strong>Thông tin website</strong>
              <a href="https://online.gov.vn/nen-tang/90607e85-4a3f-49cd-b47b-d5375b0ecac5" title="Tra cứu thông báo với Bộ Công Thương" target="_blank" rel="noreferrer">
                <img src="/reference-home/bo-cong-thuong.png" alt="Đã thông báo Bộ Công Thương" width="116" height="44" loading="lazy" />
              </a>
            </div>
          </div>
        </div>
        <div className="home-wrap home-footer-bottom">
          <span>© 2026 Tiệm Vàng Kim Bảo Lâm. Nội dung giá và tồn kho được xác nhận lại tại thời điểm giao dịch.</span>
          <span>
            <a href="/bo-chinh-sach.html">Bộ chính sách</a> · <a href="/thong-tin-doanh-nghiep.html">Thông tin doanh nghiệp</a> · <a href="/sitemap.xml">Sitemap</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
