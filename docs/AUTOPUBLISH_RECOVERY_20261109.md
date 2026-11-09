# Khôi phục luồng đăng tự động — 09/11/2026

Worker vẫn chạy và có kết nối; lỗi không phải thiếu mẫu bảng giá. Facebook dừng từ lượt 08:00 ngày5/11 ở lần upload ảnh nháp chưa rõ kết quả, trước khi gọi đăng feed. Tin thị trường là một luồng khác, giữ ảnh thứ nhất của lượt cũ và chưa có bằng chứng an toàn để tiếp tục cảnh2.

## Đã thực hiện và kiểm tra thật

- Đọc queue, SQLite và biên nhận trước khi sửa. Không xóa lease, ảnh, outbox, hồ sơ Chrome hoặc ghi dữ liệu POS.
- Thêm kiểm tra quyền Page và trạng thái bài; lỗi Graph4xx giữ mã số, không lộ token/nội dung lỗi riêng. Lượt attention không ghi lại checkpoint giống hệt mỗi phút.
- Khôi phục hẹp một ảnh nháp Facebook v2, một ảnh local: chưa có photoId/publishedId/feed, quá24h, Page xác nhận đúng. Giữ state chưa rõ cũ trong draftRecovery; tạo quyền đọc media mới cho đúng asset cũ, giữ fingerprint/giá/ngày giờ. Không dùng cơ chế này cho feed có khả năng đã gửi, video, nhiều ảnh hoặc tin thị trường.
- Lượt1e98a751ec7e1f5b88b6fc5a7bd54737 có biên nhận Facebook và website; hàng đợi tự chạy sang các lượt tiếp. Facebook API xác nhận một bài tiếp theo đã xuất bản và không bị ẩn. Trình duyệt chưa đăng nhập hiện nội dung không khả dụng; chưa chứng minh khả năng xem của mọi người hay cấu hình Live/App Review phía Meta.
- Theo lựa chọn rõ của chủ tiệm: giữ head74888f4a03bc93a5fadaaf8be7240ed6, lưu đối chiếu9 bản chưa xử lý, không xóa snapshot/editions/research. Chỉ hủy write queued attempt0, không owner/lease, không downstream jobs/media/outbox/receipts. Các bản này có trạng thái superseded và audit riêng. Các lượt đã bắt đầu luôn được giữ.
- Chính sách latest-after-active: giờ phát mới chờ bản đang làm nhận đủ biên nhận; bước seed kiểm tra nguyên tử. Follow-up bỏ qua bản superseded và lấy snapshot POS đủ mới, không phát lại giá lịch sử. Bản mới12:12 ngày9/11 đã dựng ảnh/video và nhận đủ biên nhận website/Facebook; link Facebook: https://www.facebook.com/122116788465441128/posts/122126828055441128.
- Cài riêng hai file Windows worker: KBL_WINDOWS.cjs và runtime/reopen-held.cjs. Launcher hiện có tự mở worker sau restart; shortcut chạy ẩn đang trỏ D:/KBL/KHOI_DONG_WORKER_AN.vbs. Chưa kiểm tra reboot Windows thật. Khôi phục đúng owner đang giữ việc trước khi tìm việc mới; không chuyển lượt chưa rõ sang tài khoản khác. Tài khoản có lượt attention được báo attention, không giả working.

## Chưa hoàn tất

Tin thị trường vẫn giữ scene1, chưa thu được scene2; Gemini đã báo về worker nhưng thiếu bằng chứng phiên ảnh trong đúng tab. Đã yêu cầu chủ đọc trạng thái tiện ích trong Chrome Bủn. Không gửi lại prompt, không tạo biên nhận giả, không đánh dấu toàn bộ hệ thống xong. Tư vấn API và legacy consult không thuộc lần sửa này.

YouTube/TikTok chưa có cấu hình/kết nối nhận bài; không có biên nhận hai kênh này và không tự thêm kênh.

## Kiểm chứng và phạm vi

402 kiểm tra toàn bộ qua; kiểm tra kiểu web và build Cloudflare qua. Có kiểm thử SQLite thật cho archive/CAS, chống đổi asset, lỗi quyền, không replay public feed, giữ lịch/giá cũ và chọn snapshot mới. Kiểm thử Windows worker gồm reboot tiến trình thật; chưa thử boot máy hay Chrome UI thật trực tiếp. POS archive vẫn đúng hash trước tác vụ. Không đổi POS, công thức/phiếu/dữ liệu, giao diện web công khai, DNS, migrations hay bật dịch vụ trả phí.

Bản Cloudflare: c309e037-3714-46ba-a99e-1cbf68d42489. Không đẩy nguồn lên GitHub công khai; đồng bộ nguồn cục bộ và ZIP đầy đủ. Bằng chứng cấu trúc: AUTOPUBLISH_RECOVERY_VERIFICATION_20261109.json.
