# Website Kim Bảo Lâm đã phát hành — 09/11/2026

Đã phát hành bản chủ tiệm chốt lên https://tiemvangkimbaolam.id.vn/ và kiểm tra trực tiếp trên tên miền. Cloudflare version2560a14a-74bd-42af-add7-12870ead30f4, deployment1e3bab75-d3b2-4671-a42f-c5da63af120f, chạy100%, lúc11:15 ngày09/11/2026 theo giờ Việt Nam. Chủ đã chốt phát hành và tự hoàn tất kết nối Cloudflare. Không còn chờ duyệt phát hành bản này.

Giữ màu trắng ngà/đồng, bảng giá bo góc, giá thế giới và USD, chân trang đủ thông tin, AI/làm mới/lên đầu; danh mục bám cuộn; XAU/USD cùng một hàng. Bỏ màn chào chờ; công cụ nặng mở khi cần. Giá trên tên miền là dữ liệu đang cập nhật của website, không phải bản chụp04/11 của local preview.

## Kiểm chứng

- 383kiểm tra đạt; build Cloudflare, kiểu phần web, hash nguồn và dry-run đạt trước phát hành. Mã ứng dụng đã kiểm tra tại e254526, tích hợp nguồn chính tại ad49f26; phần bổ sung sau là hồ sơ phát hành.
- Đã kiểm tra tên miền thật: giá mua/bán và thời điểm nguồn, giá thế giới/VCB USD, làm mới, AI mở/đóng không gửi câu hỏi, TradingView mở inline, tìm mãKBL-KS3P4B, danh mục bám dưới header khi cuộn, lên đầu trang. Màn hình trình duyệt nhỏ không tràn ngang, XAU/USD một hàng. Chưa có kiểm tra điện thoại vật lý; không khẳng định đã thử thiết bị thật.
- Công cụ cầm đồ trên website:100triệu/30ngày=3triệu;100000001đ/30ngày=2500000đ. LS1.5% cố định; phí.5/.5/.5 hoặc.4/.3/.3; tính ngày nhận cầm. Chỉ thử tính tại trình duyệt, không tạo phiếu/đơn/hồ sơ thật.
- Lighthouse13.6.0 **trên tên miền thật, đo bằng Chrome cục bộ giả lập thiết bị**, hai lượt mỗi khổ: mobile hiệu năng98–100, trợ năng100, LCP1.309–1.387s; desktop95–96, trợ năng100, LCP1.377–1.443s. Không phải số liệu người dùng thực/p75, không phải phép đo PageSpeed API. Các điểm trong báo cáo04/11 và bản thử cục bộ là phép đo khác.
- Toàn bộ tên binding DB/R2, biến xác thực và tên secret sau phát hành khớp trước phát hành. Không đổi DNS, migrations, resource, tài khoản, khóa, công thức/dữ liệu POS hoặc mã điều phối worker. Lịch chạy giữ * * * * *. Không gửi lại hay hủy job. Những kiểm tra này không là bằng chứng một bài mạng xã hội mới đã được đăng.

## Ảnh và nguồn

Khu nổi bật tiếp tục chờ sản phẩm được chọn trưng bày có ảnh đúng mã. Trên dữ liệu thật lúc kiểm tra, tabTất cả hiện12mẫu đầu và361mẫu còn lại;12mẫu đầu chưa có ảnh. Không ghép ảnh khác hay tạo ảnh hàng hóa để lấp chỗ trống. Cần ảnh đúngSKU trước khi trưng bày. Tên, giá, trọng lượng và tài sản gốc được giữ nguyên.

Nguồn đầy đủ: outputs/KBL_MAU_WORKER_VA_KET_NOI_SOURCE.zip; không có DB, cấu hình bí mật, hồ sơ Chrome hoặc tệp ngoài ứng dụng. Nguồn được lưu cục bộ trong D:/KBL/kbl-web và workspace. Không đẩy kho GitHub công khai vì chưa có cho phép riêng; việc này không chặn website đã phát hành.

Ảnh tên miền thật: outputs/KBL_WEB_DA_PHAT_HANH_DESKTOP_20261109.jpg và outputs/KBL_WEB_DA_PHAT_HANH_MOBILE_20261109.jpg. Chi tiết kiểm chứng: docs/WEBSITE_RELEASE_VERIFICATION_20261109.json.

## Hoàn tác khi có sự cố

Phiên bản trước38dbaf55-0975-420c-9da3-474a70f40e87 đã ghi lại trước phát hành. Dùng Wrangler rollback đúng phiên bản và worker kbl-web-moi; không thay DB/DNS, không chạy migration hoặc reset công việc. Chưa cần và chưa thực hiện hoàn tác. Log phát hành/phiên bản trước được giữ cục bộ trong work/website-rebuild-20261104/; không chứa giá trị khóa.
