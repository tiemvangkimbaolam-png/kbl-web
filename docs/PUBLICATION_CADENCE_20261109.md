# Lịch xuất bản đã áp dụng — 09/11/2026

Chủ chốt bảng giá chỉ 08:00,13:00,19:30 giờ Việt Nam, sản phẩm chia lịch từng kênh/ngày, điểm tin08:00 và khi có tin thật ảnh hưởng giá vàng. Tự đăng sau kiểm tra máy/biên tập độc lập, không chờ chủ duyệt ở các kênh hỗ trợ. Không thay công thức/dữ liệu POS, tài khoản đích, việc đã chốt hoặc chưa rõ kết quả.

## Đã cấu hình thật

- Chính sách scheduled-and-events-v1 đã lưu bằng UI Admin, xác nhận lại từ D1 và sau reload. teamEnabled/publicationEnabled/autoResearch/autoProducts bật; autoOutlook cũ06:30/18:30 tắt.
- Bảng giá chỉ tạo ở08:00/13:00/19:30; bỏ follow-up theo thay đổi giá và khi mới liên kết kênh. Một slot một snapshot thật, cửa sổ lấy dữ liệu15phút; lỡ mốc bỏ qua, không bù lịch sử. Luôn chờ bài trước đủ biên nhận, không xếp dồn. File/giá/việc cũ vẫn giữ. Tạo/dựng/gửi thực tế có độ trễ theo worker và nền tảng, không hứa đăng chính xác từng giây.
- Sản phẩm tạm chốt phương án đề nghị do chưa có trả lời câu hỏi lựa chọn: Facebook09h, Instagram10h, Threads11h, YouTube14h, TikTok15h, Telegram16h, Zalo17h; mỗi kênh một SKU khác nhau/ngày. Có tùy chọn luân phiên mỗi ngày một kênh lúc10h. Chỉ bắt đầu kênh đã chọn và đang bật; không có ảnh thật đúng mã/còn hàng/trưng bày thì không tạo bài. Vẫn giữ ảnh trước/video sau120phút cho kênh hỗ trợ, YouTube/TikTok chỉ video. Hiện0 sản phẩm có ảnh đạt kiểm tra; không khẳng định đã đăng sản phẩm.
- Điểm tin08:00 tạo duy nhất một yêu cầu tổng hợp24giờ. Bộ đọc RSS5phút lấy VnExpress Kinh doanh/Thế giới, Fed monetary và BLS; link/date/host được kiểm tra, chặn redirect/entity/quá hạn/quá kích thước; tối đa3 đầu mối ảnh hưởng thị trường mỗi giờ, URL dùng stableID chống lặp. Đầu mối không là bài đã duyệt: vẫn phải tải toàn bài, xác minh và duyệt độc lập rồi tạo ảnh/video/đăng. Không tạo chủ đề ngẫu nhiên mỗi giờ. Tin thị trường mới ưu tiên trước điểm tin và tin cũ; không xóa hoặc gửi lại lượt cũ chưa rõ kết quả.
- Bộ theo dõi đã chạy trên production, đủ4 nguồn không lỗi, lượt kiểm tra không có đầu mối trong30phút gần nhất nên tạo0 bài. Không bịa tin để lấp lịch. Chỉ bao phủ các nguồn đã cấu hình, không hứa phát hiện mọi sự kiện toàn cầu.

## TikTok

Chủ xác nhận công khai @kim.bo.lm.tim.vng, Xác nhận sử dụng nhạc và quảng bá chính tiệm. Bộ kiểm duyệt từng chặn tự khai báo quảng bá khi chưa có xác nhận; sau câu trả lời trực tiếp đã thao tác đúng lựa chọn. Nút gửi trả lỗi preview hết hạn, nên không có delivery/upload/biên nhận TikTok. Không tự gia hạn hoặc đổi số liệu/bài đã duyệt. Kết nối vẫn connected.

Theo Content Sharing Guidelines, cần lựa chọn privacy và express consent cho mỗi video. Không tự tạo nonce/đánh dấu consent từ quyền duyệt chung. Các kênh khác đã liên kết tự xuất bản sau gate kiểm tra; kênh chưa nối tiếp tục chờ sẵn. Chưa kiểm chứng public-post audit, không coi Live app là được phép đăng công khai.

## Kiểm chứng

435 test pass, 0 fail/skip; TypeScript và Cloudflare build pass. Test có đồng thời, đúng19:30, trước/ngoài mốc không capture, không follow-up khi giá đổi, không xếp thêm sau bài đang giữ, product1SKU/đích/ngày, vòng7ngày, RSS lỗi/già/future/host/entity, dedup và cap sự kiện. Đó là fixture. Thực tế đã lưu lịch qua Admin, đọc lại D1, reload UI, xác nhận monitor chạy trên Cloudflare và không sinh thêm gold sau lúc lưu chính sách. Các mốc ngày mai và bài tin mới tương lai chưa có biên nhận để nghiệm thu.

Version8b96099f-e15e-4a05-b666-20981c1fcd25. Không migration, DNS, công khai GitHub, sửa POS hoặc cài lại worker. Xem PUBLICATION_CADENCE_VERIFICATION_20261109.json và ảnh KBL_LICH_DANG_TU_DONG_20261109.png trong outputs.
