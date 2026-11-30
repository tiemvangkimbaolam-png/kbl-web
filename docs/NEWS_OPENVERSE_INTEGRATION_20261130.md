# Tin tự động — Openverse và biểu đồ đúng dữ kiện

Đã ghép các module cloud `00afcc5` vào bản API-news hiện tại bằng adapter riêng, không ghi đè pipeline cũ từ GitHub. Cloudflare đã phát hành version `53fded84-e39a-4d12-8c9a-6478750e8915`. Bộ mới đã cài vào `D:/KBL/LocalWorker` khi render-active=null, khởi động lại ẩn và heartbeat báo online. Settings hiện có vẫn bật team/API-news/publication. Không tạo thêm runner, lịch Windows hoặc tác vụ Codex để vận hành tin.

## Luồng đang cài

Cron hiện có lấy RSS/Atom và lịch BLS/Fed, tạo tin tương lai mang `newsVisualPolicy=openverse-price-v1`. API hiện có viết, model khác kiểm tra; local worker tự chọn ảnh Openverse/Commons, chốt manifest/hash, dựng video có giọng Hoài My/mốc chữ thật, phụ đề, zoom và chuyển cảnh; hệ thống hiện có gửi qua các kết nối đã chọn. Không cần Codex giữ chat mở. Máy local worker vẫn phải bật, có mạng; quyền API/TTS và quyền đăng nền tảng phải còn hiệu lực.

- Điểm tin chuẩn bị 08:20, chỉ được xuất bản từ **08:30** giờ Việt Nam. Triển vọng tuần sau chuẩn bị 17:50 Chủ nhật, xuất bản từ **18:00**, có điều kiện cho chiều tăng/giảm và yếu tố theo dõi. Đây là giờ cho phép giao, không phải cam kết nhà cung cấp hoàn thành đúng giây đó.
- Lịch Fed/CPI/việc làm từ nguồn chính thức, có xử lý giờ mùa hè Mỹ: kịch bản khoảng 60 phút trước; bản sau chỉ tạo khi đọc thấy release chính thức đúng loại và sau giờ công bố. Không có release thì chưa tạo bản sau. Tin khẩn cần hai nhà xuất bản về cùng nhóm sự kiện; tin nhỏ vào tổng hợp. Giãn giữa tin 18 phút, tránh 15 phút trước đến 20 phút sau bảng giá. Giữ các guard chống trùng và hạn mức 24 lượt text API/ngày.
- Nguồn ảnh không cần Pexels key: Openverse tìm, Commons xác minh gốc; giới hạn host công khai, DNS, redirect, kích thước, pixel, JPEG/PNG, cache theo hash. Hỗ trợ liên kết curid thực tế của Openverse và thumb.wikimedia.org. Loại hình điện thoại/ChatGPT, hình sai loại tiền, ảnh đang chờ rà quyền, tai nạn/ảnh vệ tinh không phù hợp. Chỉ CC0/PDM/CC BY; lưu tên tác giả, giấy phép, trang gốc và thay đổi. Hết nguồn/không khớp thì dùng thẻ dữ kiện, không lấy ảnh không rõ quyền. Metadata là kiểm tra máy, không được gọi là đã có người/model xem từng pixel.
- Mỗi cảnh giá dùng **cùng bộ số đã chốt với lời đọc**. Nguồn hiện tại là lịch sử XAU/USD tham khảo mà hệ thống đã ghi nhận mỗi 5 phút; có nhãn quan sát, không phải tick hoặc báo giá giao dịch. Chỉ dùng các mốc trước thời điểm chốt; thiếu đầu/cuối, cũ hoặc sai nguồn thì không cấp chuỗi. Có khoảng trống thì hiện hai mốc thật, không nối thành đường liên tục. Tin quá khứ không được gắn chuỗi hiện tại. Thiếu chuỗi cho dữ kiện giá trong bài thì hiện thẻ có nhãn thiếu chuỗi, không vẽ xu hướng giả.
- Ảnh/đồ thị chốt trước cache video; server kiểm tra manifest khớp script, dữ kiện giá đã duyệt, hash và đủ thẻ. Website và caption có credit/giấy phép; video ghi rõ hình minh họa. Thẻ giá/sản phẩm, nguồn/công thức POS, lịch bảng giá **08:00/13:00/19:30**, auth, kết nối, lease và outbox/receipt cũ giữ nguyên. Hồ sơ đã có không bị đổi policy hay phát lại.

## Bằng chứng và giới hạn

- 89 kiểm tra liên quan đạt (87 lượt tổng và 2 kiểm tra lịch/Atom bổ sung). SQLite/HTTP/model/bridge phần lớn dùng fixture; các bài FFmpeg smoke chạy thật. Cloudflare build đạt; TypeScript không có lỗi mới ở phần đã sửa, còn lỗi có sẵn `windows/remotion/src/Root.tsx:7` về số tham số kiểu.
- Chính bộ **đã cài** dựng MP4 55 giây, 1080×1920, H.264/yuv420p/AAC, 7.490.311 bytes, giọng Edge Hoài My và mốc chữ thật. 288 mốc giá công khai, 3 cảnh dùng ảnh tự tải qua Openverse (2 ảnh khác nhau); đã xem cảnh giá, kinh tế và tàu dầu. Mẫu giữ lại phần bối cảnh của tin đã duyệt trước, chỉ để kiểm chứng, **không đăng lại** và không phải biên nhận một bản tin mới. Nguồn/hash/giấy phép trong INPUT.json của đầu ra local.
- D1 đọc đúng settings/worker để xác minh: news policy bật, worker online, 2 rows_read và 0 rows_written. Gói tải worker có cùng source module và giấy phép font. Không chạy migration, đổi DNS/gói dịch vụ hay reset job.
- **Chưa quan sát lượt 08:30 và biên nhận xã hội tương lai bằng phiên bản này.** Không gọi video mẫu là đã đăng theo lịch.
- **Detector vàng giảm mạnh vẫn tắt**: nguồn tham khảo 5 phút hiện tại chưa đáp ứng feed nội phiên được phép dùng và độ mới tối đa 2 phút. Mức 1%/15 phút vẫn chưa chốt. Không tự gắn nhãn “vàng sập” từ chuỗi không đạt. Tin sự kiện có nguồn và tin định kỳ hoạt động riêng.
- TikTok vẫn cần các điều kiện/đồng ý từng video của nền tảng; không biến OAuth thành chấp thuận từng bài. YouTube Testing và lỗi Groq/quota/phiên kết nối đã ghi trong báo cáo cũ vẫn có thể ảnh hưởng giao. Chỉ kết luận đã đăng khi có receipt thật.

## Tệp chính

Backend: news-watch.ts, news-calendar.mjs, news-automation.ts, news-visual-core.mjs, pipeline.ts, news-public.mjs và caption/trang nguồn. Native: news-integrated.cjs, news-motion-data.cjs, news/media.cjs + http.cjs/core.cjs; render.cjs chỉ rẽ vào bộ mới với policy mới. `news-motion.cjs` cũ giữ nguyên cho hồ sơ cũ. Không chạy thêm `windows/news/runner.cjs` bên cạnh worker đã cài; module đó là nền độc lập từ cloud, không phải dịch vụ thứ hai đang bật.

Hoàn tác phần native nếu cần: chỉ khôi phục render.cjs từ maintenance-backup/news-openverse-20261130 khi worker rảnh, không xóa ledger, video, ảnh, lease hoặc configuration. Việc hoàn tác backend phải xét hồ sơ policy mới còn mở, không rollback mù khi đã có giao bài.
