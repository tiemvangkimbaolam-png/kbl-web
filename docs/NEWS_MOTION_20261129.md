# Bản dựng tin có ảnh và chuyển động

Phạm vi: chỉ video `kind=news`, `newsPolicy=api-local-news-v1`. Tin mới dùng bộ dựng trong local worker, không cần Codex hoặc người điều khiển tạo ảnh/dựng từng bài. Website/cron vẫn tự lấy nguồn, gọi API viết/kiểm tra, giao việc cho worker và đăng qua các kết nối đã chọn. Máy worker phải bật và có mạng; dịch vụ giọng đọc và quyền nền tảng phải còn hoạt động.

Worker tự chọn trong bộ ảnh minh họa AI đã cài theo dữ kiện: vàng, kinh tế/USD, vận tải. Đây là bộ ảnh dùng lại, không phải API tạo ảnh mới riêng cho từng sự kiện. Các chủ đề khác dùng hình vàng tổng quát. Nhãn “Ảnh minh họa AI · không phải ảnh sự kiện” luôn hiện trên video; không dựng hiện trường tấn công giả.

Ảnh có phóng nhẹ; cảnh bám mốc chữ của lời đọc thật, mỗi cảnh tối đa 7,5 giây, chuyển mềm 0,55 giây. Có mở đầu, dữ kiện, kết bài, nguồn và phụ đề. Lời đọc và số liệu đã duyệt giữ nguyên. Version bộ dựng và hash ba ảnh nằm trong hash đầu vào để không dùng nhầm video cache cũ.

Không đổi lịch giá, bộ ảnh/giọng/công thức giá, luồng sản phẩm, POS, kết nối hay outbox đã có biên nhận. Không đăng lại bản tin đã xuất bản chỉ để thử giao diện. Bản mẫu dùng nội dung/giọng thật đã xuất bản, dựng riêng trên máy; mẫu không phải biên nhận của bản đăng mới.

Mã chính: windows/news-motion.cjs và nhánh API-news trong windows/render.cjs. Manifest và prompt của ảnh ở windows/news-assets. Thiếu ảnh/sai hash thì dừng riêng việc tin để đối soát; không âm thầm trở về bản chữ rồi ghi thành công. Luồng giữ việc/lease hiện có được giữ nguyên.

Kiểm tra: kế hoạch cảnh liên tục đúng thời lượng, độ chồng chuyển cảnh, mốc chữ thật, chủ đề minh họa, hash/nhãn ảnh và nhánh giá/sản phẩm; FFmpeg thật dựng MP4 46 giây. Xem báo cáo nghiệm thu kèm bộ nguồn để biết trạng thái cài đặt và bản mẫu.

## Nghiệm thu cài đặt 29/11/2026

- 107 kiểm thử liên quan qua. FFmpeg trên chính bộ cài `D:/KBL/LocalWorker/render.cjs` tự dựng lại từ đầu bằng giọng/mốc chữ thật trong cache: 46 giây, 1080×1920, H.264/AAC, 9 cảnh, 5.225.206 bytes. Đã xem khung vàng/kinh tế/tàu biển, khung chuyển cảnh và xác nhận vùng ảnh đổi giữa hai giây bằng hash frame. Kiểm chứng dùng bridge local thay upload, không có bài công khai mới hoặc reset job cũ.
- Worker chỉ được dừng/mở lại sau khi ledger cho thấy render-active=null. Tiến trình ẩn đã lên lại; máy chủ báo online và có cả image/render. Shortcut Windows hiện có đi qua `D:/KBL/KHOI_DONG_WORKER_AN.vbs` → worker-autostart.cjs → LocalWorker/launcher.cjs → KBL_WINDOWS.cjs, ưu tiên đúng bộ vừa cài. Không cần Codex giữ chat mở.
- Gói tải worker đã phát hành trong Cloudflare version `15d843f2-627f-4c13-82ca-612857bc21b2`. Không đổi backend/lịch/nguồn giá. Ba ảnh và mã mới nằm trong bộ cài/source; không phụ thuộc thư mục generated_images của Codex lúc vận hành.
- Những bản tin mới dùng layout mới tự động. Bản tin cũ đã đăng được giữ nguyên. Chưa chờ để quan sát lượt 08:00 ngày tiếp theo; không gọi bản mẫu local là bằng chứng đã đăng đúng giờ lượt tương lai. Hạn chế Groq401, quyền YouTube Testing và đồng ý từng bài TikTok của luồng trước vẫn được ghi nhận trong NEWS_API_LOCAL_20261129.md.

## Nền sáng theo website

Theo phản hồi tiếp theo của chủ tiệm, version `news-illustrated-motion-v2-ivory` đổi nền sang trắng ngà `#fffdfb`, nền kem `#fff2e9`, nhấn đồng `#9b4d2d`, đường viền `#ead1bf`. Dùng lại chính hằng màu của bộ thẻ hiện có, không sửa hằng màu của thẻ giá/sản phẩm. Ảnh được đặt trong khung 952×710 trên nền sáng, phụ đề chữ đậm thay cho chữ trắng trên navy. Giữ nguyên nguồn và lời đọc.

Manifest ảnh vẫn là v1 vì ba ảnh không đổi. Version bộ dựng mới nằm trong inputHash để tách cache với video navy. Đã qua 5 kiểm thử bộ dựng và xem các khung vàng/kinh tế/tàu biển của MP4 thật 46 giây. Việc chọn ảnh/dựng là tự động trong worker; ảnh là bộ dùng lại đã cài sẵn do OpenAI image_gen tạo trước, không phải ảnh API sinh mới mỗi bản tin.

Đã cài v2 khi worker rảnh và mở lại ẩn. Chính bộ cài tự dựng local video v2 46 giây, 3.988.548 bytes, SHA-256 `f49ccbd6ff454d4b3ba00848df5a10253bc6bb884ca1ddf7e73bc9b4cdcfe2b3`; giọng/phụ đề có cùng hash với bản trước. Mẫu lưu riêng, không gửi đăng lại. Gói tải worker được cập nhật trong Cloudflare version `33449f34-132c-4849-8c05-20a86d390132`.
