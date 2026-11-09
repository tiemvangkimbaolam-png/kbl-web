# Sản phẩm và tin tức — 09/11/2026

Đã cài và phát hành phần sửa điều kiện đăng sản phẩm. Chưa nghiệm thu hai luồng là đã thông suốt: chưa có ảnh sản phẩm đúng mã để đăng thật; bản tin cũ còn giữ cảnh ảnh thứ hai trong phiên Gemini chưa đối soát được.

## Phần đã sửa

- Worker xác minh lại kho không đổi mỗi 3 phút sau khi đọc và kiểm tra thành công file POS. API chỉ làm mới biên nhận/digest, không ghi lại cả kho khi nội dung không đổi. File hỏng hoặc không đọc được không được làm mới trạng thái.
- Lượt sản phẩm mới chốt từ 1 đến 3 món mới, còn hàng, đang trưng bày, có trọng lượng/giá hợp lệ và ảnh gốc riêng biệt. Đặt chỗ cả bộ nguyên tử, không đăng lại SKU đã dùng. Bản đã chốt trước đây vẫn giữ hợp đồng ba món.
- Cùng số món được dùng xuyên suốt lời đọc, ảnh gốc, thẻ giá, dựng MP4, kiểm tra kết quả và biên nhận. Mẫu local, caption/hashtag từng nền tảng, lịch ảnh trước/video sau được giữ.
- Có cơ chế giữ riêng cặp SKU/hash ảnh sai khỏi lượt đăng mới và kiểm tra lại trước xuất bản. Không sửa/xóa ảnh, mã hàng, tên món, giá, tồn kho hay POS. Ảnh thay thế có hash khác không bị giữ theo ảnh cũ.
- Admin → Sản phẩm hiển thị số món đủ điều kiện, thời gian xác minh kho và ảnh đang cần đối chiếu. Gói Windows đầy đủ tải từ Admin đã cập nhật; không còn dẫn người dùng từ khu tự động sang bản vá ba món cũ.
- Lệnh mở Chrome hiện lại đúng cửa sổ của tài khoản đã được xác minh HWND/PID/thời gian khởi động. Không nới điều kiện xác minh cuộc trò chuyện, không tự gửi prompt hay tạo chat thay thế.

## Kiểm tra thực tế

- Cloudflare: `504c440c-7469-46a5-9b0f-ee9b61629ec6`; giữ nguyên DB/R2/cron/biến bảo mật, không migration hoặc đổi DNS.
- Local worker đã nhận bộ dựng mới, vẫn dùng launcher và ledger hiện có. Không đóng Chrome/POS. API thật trả kho còn mới, số món đủ điều kiện bằng 0, giữ ảnh sai có tính lặp an toàn.
- Nguồn ảnh POS có đúng một ảnh: `KBL-KA96VM`, tên món “Nhẫn”, nhưng ảnh được xem trực tiếp là dây chuyền. Đã giữ đúng cặp này. Cần bổ sung ảnh thật đúng mã từ POS; không lấy ảnh minh họa thay hàng thật để tạo biên nhận.
- Đội AI đang bật và chia việc linh hoạt (`specialistRouting=false`); tự tìm tin và nhận định đều bật. Không bật kênh YouTube chưa kết nối hoặc thêm dịch vụ AI trả phí.
- Bản tin `46b720c0febe67e4eb730a0dced02561`: tìm nguồn, viết và duyệt đã xong; ảnh thứ nhất còn nguyên trong ledger, cảnh thứ hai còn attention. Không reset job/lease/nonce, không gửi lại yêu cầu ảnh.
- Đã mở lại cửa sổ Google Gemini. Công cụ Windows bị dừng vì không xác minh được URL trang; không tiếp tục điều khiển bằng đường khác. Chủ tiệm trả lời: “Không thấy cuộc trò chuyện cũ hoặc cần đăng nhập”. Chưa xác định được trường hợp cụ thể hơn.
- Ứng dụng POS giữ nguyên SHA-256 `a283b192c2f14bf1e8150997c86a2a082d3268c677fd5b7d069b55f5b30b3aa9`.

## Kiểm thử và giới hạn

410 kiểm thử qua, không bỏ qua bài nào; kiểm tra kiểu web và build Cloudflare qua. SQLite/API fixture kiểm tra lượt 1/2/3 món, đặt chỗ đồng thời, ảnh trùng/sai mã, kho cũ/hỏng, quyền API, giá chốt và chống đăng trùng. FFmpeg/ffprobe dựng và kiểm tra MP4 1080×1920 H.264/AAC từ một món mẫu. Lời nói thử trong kiểm thử là âm thanh tổng hợp fixture, không phải phép đo chất lượng giọng thật hoặc bài đăng thật.

Chưa kiểm tra giao diện Admin mới qua trình duyệt/điện thoại vì công cụ điều khiển đã dừng. Chưa có biên nhận đăng sản phẩm hoặc tin tức mới. Các biên nhận giá vàng đã có trước đó không được dùng làm bằng chứng thay thế.

## Bước còn lại

1. Trong POS, gắn ít nhất một ảnh thật đúng mã hàng, còn hàng và đang trưng bày. Khi đồng bộ thành công, lượt lịch tiếp theo có thể chốt 1–3 món.
2. Mở lại đúng cuộc trò chuyện cũ của Gemini “Bủn” trong hồ sơ đã ghép; đăng nhập nếu cần. Đối soát cảnh thứ hai trước khi tiếp tục. Nếu mất hẳn cuộc trò chuyện, cần quyết định lưu hồ sơ cũ để đối soát riêng; chưa tự bỏ qua bản đang làm.
3. Thu và kiểm tra biên nhận website/Facebook của từng luồng. Chỉ khi đó mới chốt nghiệm thu toàn bộ.
