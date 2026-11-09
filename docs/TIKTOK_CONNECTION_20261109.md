# Kết nối TikTok hiện có — 09/11/2026

Chủ tiệm yêu cầu kết nối TikTok, đăng nhập Developers và cho phép chuyển Client Key/Client Secret của ứng dụng Live Kim Bảo Lâm (App ID7681206935328278549) vào vault mã hóa của KBL. Chủ tự đăng nhập tài khoản TikTok và xác nhận quyền cuối cùng.

## Đã làm thật

- Xem đúng ứng dụng có biểu trưng KBL, trạng thái Production Live, tên miền cửa hàng, Login Kit/Content Posting API và ba scope user.info.basic, video.publish, video.upload. Không sửa/xóa hai ứng dụng khác.
- TikTok URL properties xác nhận domain tiemvangkimbaolam.id.vn đã verified. Không tạo thêm domain hay revision, không bấm Reapply audit.
- Redirect URI đã đăng ký là /api/admin/publisher/oauth/callback/tiktok. Thêm compatibility alias vào KBL, giữ nguyên Access owner, kiểm tra origin/platform/path/app hash, TTL và state dùng một lần. Authorization và đổi token dùng đúng cùng URI đã chốt. Callback mode chỉ có hai giá trị cố định, không cho URL ngoài.
- Bổ sung lựa chọn callback trên form TikTok Admin. Khóa được lấy qua đúng ô hiển thị sau khi chủ cho phép, che lại ngay, điền qua UI KBL và lưu thành công trong vault. Ô Secret đã xóa sau lưu; biến tạm cũng đã xóa. Không đưa khóa/token vào báo cáo, source hoặc ZIP.
- Nút Thêm tài khoản đã mở trang đăng nhập tài khoản TikTok trên www.tiktok.com. Trang Developers là phiên khác; đăng nhập Developers không tự liên kết tài khoản đăng video. Đã mở lựa chọn QR để chủ dùng điện thoại tiếp tục.

## Chưa xác nhận

Chưa có social-connection TikTok hoặc biên nhận video thật tại mốc báo cáo. Đang chờ chủ đăng nhập TikTok và tự đồng ý quyền. Production Live không chứng minh Direct Post đã qua audit công khai; màn ứng dụng còn hiện Reapply. Chưa thay trạng thái audit, chưa khẳng định đăng được công khai. Sau callback cần đối chiếu targetLabel/id và creator info thực tế, dựng snapshot POS mới, rồi chủ xem trước/duyệt từng video.

## Kiểm tra

426 test pass, 0 fail/skip; web TypeScript và Cloudflare build pass. Có test OAuth cũ/new URI, cùng URI ở token exchange, chặn host/route khác, state owner/one-use, alias API, vault và không ảnh hưởng provider khác. Đây là fixture, khác với callback và bài thật đang chờ chủ.

Triển khai version c6e73966-45e5-4a77-96fd-90a5196bc5ce, giữ vars/bindings/cron, không migration/DNS/POS/worker runtime. Xem TIKTOK_CONNECTION_VERIFICATION_20261109.json.
