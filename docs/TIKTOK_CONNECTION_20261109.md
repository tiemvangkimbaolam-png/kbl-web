# Kết nối TikTok hiện có — 09/11/2026

Chủ tiệm yêu cầu kết nối TikTok, đăng nhập Developers và cho phép chuyển Client Key/Client Secret của ứng dụng Live Kim Bảo Lâm (App ID7681206935328278549) vào vault mã hóa của KBL. Chủ tự đăng nhập tài khoản TikTok và xác nhận quyền cuối cùng.

## Đã làm thật

- Xem đúng ứng dụng có biểu trưng KBL, trạng thái Production Live, tên miền cửa hàng, Login Kit/Content Posting API và ba scope user.info.basic, video.publish, video.upload. Không sửa/xóa hai ứng dụng khác.
- TikTok URL properties xác nhận domain tiemvangkimbaolam.id.vn đã verified. Không tạo thêm domain hay revision, không bấm Reapply audit.
- Redirect URI đã đăng ký là /api/admin/publisher/oauth/callback/tiktok. Thêm compatibility alias vào KBL, giữ nguyên Access owner, kiểm tra origin/platform/path/app hash, TTL và state dùng một lần. Authorization và đổi token dùng đúng cùng URI đã chốt. Callback mode chỉ có hai giá trị cố định, không cho URL ngoài.
- Bổ sung lựa chọn callback trên form TikTok Admin. Khóa được lấy qua đúng ô hiển thị sau khi chủ cho phép, che lại ngay, điền qua UI KBL và lưu thành công trong vault. Ô Secret đã xóa sau lưu; biến tạm cũng đã xóa. Không đưa khóa/token vào báo cáo, source hoặc ZIP.
- Nút Thêm tài khoản đã mở trang đăng nhập tài khoản TikTok trên www.tiktok.com. Trang Developers là phiên khác; đăng nhập Developers không tự liên kết tài khoản đăng video. Đã mở lựa chọn QR để chủ dùng điện thoại tiếp tục.

## Sửa nút cấp quyền và xác nhận thực tế

Chủ báo bấm cấp quyền không được. Trang TikTok cho thấy nút Tiếp tục bật, không bị che; console có lỗi account-api/authBroadcast. Consent đang xin thêm video.upload trong khi ứng dụng đã có user.info.basic và video.publish. KBL không dùng endpoint bản nháp, nên bỏ scope dư và bắt đầu lại đúng luồng OAuth. Không sửa JavaScript của TikTok, không ép bấm consent, không đổi revision/quyền đăng ký trên Developers. Chưa kết luận lỗi console cụ thể do nguyên nhân nào.

Phiên mới đã trả về Admin thành công với social-connection TikTok 70fdcf49ec7346aab86b8e78ed67fcc3, trạng thái connected, đúng Tiệm Vàng Kim Bảo Lâm. Tự chọn nhận video theo cấu hình chủ đã bật. Worker tự tạo lượt bảng giá mới 6666c2c8e33375872ab3ce04cebb16f0. Màn xem trước thực tế đã gọi creator-info thành công: @kim.bo.lm.tim.vng, video 42 giây, tài khoản cho tối đa 3600 giây, privacy Mọi người/Bạn bè/Chỉ mình tôi. Không chọn sẵn privacy, không tick consent, không gửi video.

## Còn lại

Kết nối TikTok đã xác nhận. Chủ cần xem video và chọn quyền riêng tư/khai báo phù hợp rồi tự xác nhận từng bài. Preview chỉ có hiệu lực 5 phút; hết hạn bấm Xem trước lại và chỉ dùng bản giá đủ mới. Chưa có biên nhận TikTok thật, chưa chứng minh Direct Post audit công khai được duyệt; Live app và các privacy options không thay thế chứng cứ audit. Các đầu vào sản phẩm/tin thị trường và kênh chưa liên kết khác vẫn như báo cáo trước.

## Kiểm tra

427 test pass, 0 fail/skip; web TypeScript và Cloudflare build pass. Fixture kiểm tra scope tối thiểu, alias callback, state owner/one-use và URI exchange. Khác với fixture, callback, tài khoản, auto-enrollment và creator preview ở trên đã được xác nhận trên hệ thống thật.

Triển khai version 5b6a4dbe-4440-4ab3-8b34-026cc39038ef, giữ vars/bindings/cron, không migration/DNS/POS/worker runtime. Xem TIKTOK_CONNECTION_VERIFICATION_20261109.json và ảnh KBL_TIKTOK_DA_KET_NOI_20261109.png/KBL_TIKTOK_XEM_TRUOC_20261109.png trong outputs.
