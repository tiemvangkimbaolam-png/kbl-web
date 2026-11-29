# Bản dựng tin có ảnh và chuyển động

Phạm vi: chỉ video `kind=news`, `newsPolicy=api-local-news-v1`. Tin mới dùng bộ dựng trong local worker, không cần Codex hoặc người điều khiển tạo ảnh/dựng từng bài. Website/cron vẫn tự lấy nguồn, gọi API viết/kiểm tra, giao việc cho worker và đăng qua các kết nối đã chọn. Máy worker phải bật và có mạng; dịch vụ giọng đọc và quyền nền tảng phải còn hoạt động.

Worker tự chọn trong bộ ảnh minh họa AI đã cài theo dữ kiện: vàng, kinh tế/USD, vận tải. Đây là bộ ảnh dùng lại, không phải API tạo ảnh mới riêng cho từng sự kiện. Các chủ đề khác dùng hình vàng tổng quát. Nhãn “Ảnh minh họa AI · không phải ảnh sự kiện” luôn hiện trên video; không dựng hiện trường tấn công giả.

Ảnh có phóng nhẹ; cảnh bám mốc chữ của lời đọc thật, mỗi cảnh tối đa 7,5 giây, chuyển mềm 0,55 giây. Có mở đầu, dữ kiện, kết bài, nguồn và phụ đề. Lời đọc và số liệu đã duyệt giữ nguyên. Version bộ dựng và hash ba ảnh nằm trong hash đầu vào để không dùng nhầm video cache cũ.

Không đổi lịch giá, bộ ảnh/giọng/công thức giá, luồng sản phẩm, POS, kết nối hay outbox đã có biên nhận. Không đăng lại bản tin đã xuất bản chỉ để thử giao diện. Bản mẫu dùng nội dung/giọng thật đã xuất bản, dựng riêng trên máy; mẫu không phải biên nhận của bản đăng mới.

Mã chính: windows/news-motion.cjs và nhánh API-news trong windows/render.cjs. Manifest và prompt của ảnh ở windows/news-assets. Thiếu ảnh/sai hash thì dừng riêng việc tin để đối soát; không âm thầm trở về bản chữ rồi ghi thành công. Luồng giữ việc/lease hiện có được giữ nguyên.

Kiểm tra: kế hoạch cảnh liên tục đúng thời lượng, độ chồng chuyển cảnh, mốc chữ thật, chủ đề minh họa, hash/nhãn ảnh và nhánh giá/sản phẩm; FFmpeg thật dựng MP4 46 giây. Xem báo cáo nghiệm thu kèm bộ nguồn để biết trạng thái cài đặt và bản mẫu.
