# Tự động mọi kênh — 09/11/2026

Yêu cầu chủ tiệm: bật luồng cho mọi kênh, kênh chưa liên kết chuẩn bị sẵn để nhận việc sau khi nối tài khoản.

## Cách vận hành

- Website, Facebook, Instagram, Threads giữ nguyên tài khoản, biên nhận và bản giá đã chốt. Mọi kênh chưa nối nằm ngoài danh sách biên nhận bắt buộc của bản đang làm.
- Chế độ chờ có bảy kênh: Facebook, Instagram, Threads, YouTube, TikTok, Telegram, Zalo OA. Callback OAuth chỉ tự nhận sau khi có đúng đích đã cấp quyền; nhiều đích cần chủ chọn. Kết nối trùng không thay tài khoản đang chọn; bỏ tick Nhận bản tin mới giữ nguyên ý định tạm tắt.
- Lần bật đầu tạo đúng một bản giá POS mới nếu bản đang làm hoàn tất và nguồn còn mới, để dựng video/ảnh chuẩn bị. Nối thêm kênh giá lấy snapshot mới; không sửa kế hoạch đã chốt và không đăng dồn giá cũ.
- Bảng giá: YouTube/TikTok video đọc giá; các kênh khác ảnh + caption/hashtag. Sản phẩm/tin theo định dạng đã duyệt. Giữ tối đa sáu con trỏ chuẩn bị: ảnh và video mới nhất cho từng nhóm giá/sản phẩm/tin. File video đang được giữ chưa bị dọn; khi có bản thay thế hoàn chỉnh, file cũ chỉ được dọn nếu mọi biên nhận vốn yêu cầu đã đủ.
- TikTok đã có màn xem trước sau khi nối tài khoản: đọc creator info mới, hiển thị đúng nickname/quyền riêng tư, caption sửa được, nút cho phép tương tác và khai báo quảng bá mặc định tắt, xác nhận từng video. Nonce owner 5 phút, kiểm tra lại video/đích/thời hạn; hàng đợi độc lập tối đa 10 lượt chưa xong, không chặn luồng giá khác. Video ở R2 dùng PULL_FROM_URL, cần nền tảng duyệt ứng dụng và xác minh miền. Không đổi kế hoạch cũ; giữ kết quả chưa rõ, không gửi lại. Duyệt giá cũ hơn 5 phút bị chặn, khi nối TikTok chụp giá POS mới một lần.
- Zalo có adapter bài viết OA: tạo một lần → kiểm tra token tiến trình → kiểm tra trạng thái show và link_view từ OA. Ảnh dưới 1 MB; mã lỗi/thiếu quyền không thành biên nhận. Không gọi broadcast hoặc kích hoạt gói tính phí. Cần tài khoản OA và quyền nội dung thật để kiểm chứng ngoài môi trường thử.

## Quyền và dữ liệu bảo vệ

API `GET/POST /api/admin/publication-automation` yêu cầu owner như các API Admin khác. POST chỉ nhận xác nhận enableAll; không thu mật khẩu/token. Thông tin sẵn sàng chỉ nêu tình trạng, thời điểm và định dạng. Khóa vẫn trong vault cũ. Không thay POS, dữ liệu khách, công thức, giao diện công khai hoặc quyền tư vấn inbox.

## Kiểm chứng

422 kiểm thử qua, không bỏ qua, gồm SQLite thật trong môi trường thử, OAuth chọn đích, idempotency, pause, giữ video, bootstrap snapshot mới state machine Zalo và duyệt/gửi TikTok từ đầu đến biên nhận mô phỏng; FFmpeg dựng MP4 fixture thật. TypeScript web và build Cloudflare qua. Đây không phải bằng chứng đã đăng YouTube/TikTok/Telegram/Zalo.

Kiểm chứng production và ảnh Admin được ghi trong ALL_CHANNEL_AUTOMATION_VERIFICATION_20261109.json sau khi bật thực tế.

## Đầu vào còn thiếu

YouTube/TikTok cần ứng dụng và tài khoản được cấp quyền. Telegram cần bot/đích cho phép gửi. Zalo cần ứng dụng/OA và quyền nội dung. TikTok cần nền tảng duyệt ứng dụng/đối tượng sử dụng và xác minh quyền sở hữu miền media; chưa có bằng chứng các điều kiện này đã được cấp. Màn preview và bài TikTok thật chưa thử vì chưa có tài khoản liên kết. Sản phẩm vẫn chờ ảnh đúng SKU; bản tin AI đang giữ cuộc trò chuyện Gemini cũ cần khôi phục/đăng nhập. Chế độ chờ không bỏ qua duyệt, tự tạo ảnh hàng giả hoặc ghi nhận bài chưa đăng.

## Nguồn giao thức

- https://developers.tiktok.com/docs/en/content-sharing-guidelines
- https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post
- https://developers.tiktok.com/docs/en/content-posting-api-reference-query-creator-info
- https://stc-developers.zdn.vn/docs/v2/official-account/noi-dung/noi-dung-dang-bai-viet/
- https://stc-developers.zdn.vn/docs/v2/official-account/noi-dung/noi-dung-dang-bai-viet/kiem-tra-ket-qua-tien-trinh-tao-noi-dung
- https://stc-developers.zdn.vn/docs/v2/official-account/noi-dung/noi-dung-dang-bai-viet/lay-chi-tiet-cua-noi-dung-dang-bai-viet

Không public GitHub; giao source ZIP sạch và hợp nhất source canonical cục bộ.
