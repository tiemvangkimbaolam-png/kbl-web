# Tin tức API và video local — 29/11/2026

Phạm vi được chủ tiệm chốt: chỉ tin tức. Luồng giá vàng, sản phẩm, dữ liệu/công thức POS, kết nối và lịch giá giữ nguyên.

## Luồng mới

1. Cron hiện có theo dõi RSS công khai mỗi 5 phút; giữ URL/thời điểm nguồn. Điểm tin 08:00 giờ Việt Nam, thêm sự kiện thị trường mới có liên quan. Khi bật lần đầu, tạo một lượt tại thời điểm thực tế để nghiệm thu.
2. Đọc ít nhất hai bài trong 24 giờ, lưu nội dung, hash và thời điểm tải. RSS là đầu mối; không dùng tiêu đề RSS thay bài nguồn. Không đủ nguồn thì chờ, không bịa tin cho đủ lịch.
3. Gemini/Groq hiện có viết JSON. Mỗi dữ kiện phải có trích đoạn liên tục tối đa 25 từ trong bài đã tải; số liệu ngoài dữ kiện bị chặn. Một model thuộc họ khác kiểm tra trong ngữ cảnh riêng. Đây là kiểm tra mô hình, không phải người duyệt hay bảo đảm tuyệt đối tính đúng.
4. Windows dựng hai thẻ 1080×1920 từ mẫu local, có nguồn, thời điểm và nhãn đồ họa dữ liệu; không chờ AI tạo ảnh. Đối chiếu hash đầu vào và tệp thật trước khi dựng video.
5. Worker hiện có dựng MP4 dọc, giọng đọc thật, phụ đề theo mốc giọng và kiểm tra ffprobe. Chỉ đăng sau khi đủ các tệp và các bước kiểm tra. Kênh đã chọn nhận video kèm caption/hashtag; Zalo dùng ảnh theo khả năng hiện có. TikTok vẫn chuẩn bị riêng và giữ cổng đồng ý cho từng video.
6. Biên nhận được lưu riêng cho từng kênh. Giữ outbox/lease khi mất phản hồi; không đăng lại mù. Tin quá 6 giờ chưa xuất bản được giữ để đối chiếu khi chưa có việc dựng/đăng đang chạy hoặc outbox.

## Bật và xem trạng thái

Admin → Nội dung → **Tin tức hằng ngày · video local**. Nút bật chỉ đổi `newsAutomationPolicy` và mốc bật; không thay các cài đặt giá/sản phẩm. Kết quả nguồn/API, bước đang chạy và lỗi giữ tin hiện ở cùng khung. Không tải lại liên tục.

Lane `api-news` và index mới 0006 tách các lượt mới khỏi hàng đợi Chrome cũ. Các bản cũ không bị xóa, gửi lại hoặc thay nội dung. Lỗi API không rõ giữ lease và chuyển riêng bản tin đó sang trạng thái kiểm tra; lượt mới ngày sau không bị nó chặn. Hạn mức 24 lần gọi text API mỗi ngày; không mua thêm quota. Máy Windows phải bật, worker có kết nối và dịch vụ giọng đọc phải trả âm thanh/mốc chữ. Edge TTS có thể trả 429; không coi bộ cài có sẵn là bằng chứng dịch vụ đang chạy.

## Kiểm chứng trước phát hành

70 kiểm thử SQLite/API giả lập đã qua, gồm 12 kiểm thử mới về nguồn, số liệu, model kiểm tra, lane, cạnh tranh nhận việc, timeout, giữ kết quả, bật riêng tin và chuỗi đến biên nhận website fixture. Build Cloudflare và kiểm tra kiểu backend qua. Thẻ FFmpeg thật đã dựng và xem bố cục tiếng Việt với dữ liệu gắn nhãn kiểm thử. Các kiểm tra này chưa phải bằng chứng tin/video đã được đăng thật; nghiệm thu thực tế ghi riêng sau triển khai.

Không thay DNS, auth, secrets, cron hoặc tài nguyên Cloudflare; không sửa migration cũ. Hoàn tác mã bằng commit phát hành trước đó, không xóa index/bản ghi mới và không tự phát lại lượt có kết quả chưa rõ.

Bổ sung kiểm thử thứ 13: sau ba lỗi dựng tin, worker lưu toàn bộ lượt tại news-held, server giữ nguyên attention/lease và chặn riêng bản tin chưa có outbox/receipt. Các lượt giá vẫn có thể nhận việc. 71 kiểm thử liên quan đã qua; thêm một kiểm thử FFmpeg thật dùng giọng fixture đã qua, chưa phải dịch vụ giọng đọc thật.


Kiểm tra bổ sung: 95 kiểm thử liên quan đã qua (nguồn/API, quyền Admin/CSRF, hồi quy giá/sản phẩm, worker giữ lỗi và quota). Các lượt tin đã lên website nhưng còn chờ một kênh được đối soát riêng, không chiếm đầu hàng đợi của tin ngày sau. Không sửa/xóa outbox đang chờ. Đã phát hành bước đầu bản 35cfa391-da4e-4fc6-9c00-943c9b4d457a, bật riêng policy tin; đối chiếu cài đặt sau bật cho thấy mọi trường bảo vệ giữ nguyên. Worker ẩn đã được cập nhật ba tệp khi không có lượt dựng. Nghiệm thu video/biên nhận thật vẫn đang thực hiện.


Nghiệm thu thật phát hiện gemini-4-argon mất phản hồi ở lượt đầu. Nguồn và lease được giữ; chưa có video/bài đăng của lượt đó. Bộ chọn tin được sửa để lấy đầy đủ danh sách rồi ưu tiên Flash, không đổi giới hạn mặc định của tư vấn. Chủ tiệm cho phép tối đa hai lượt text mới theo hồ sơ gốc; policy riêng retain-and-reissue-v1 chỉ áp dụng tạo văn bản, không áp dụng outbox/đăng lại. Mỗi lượt mới đọc nguồn hiện tại, loại model lỗi, giữ hồ sơ cũ và dừng khi có dấu vết xuất bản.


Đính chính nghiệm thu 20:18 29/11: ba lỗi đầu là TypeError dựng Request do redirect=error không được workerd hỗ trợ, không phải model chậm. Thời gian đến lỗi 332–513 ms. Test workerd thật chứng minh 0 request gửi đi với tùy chọn cũ; bản sửa manual nhận JSON và trả 302 cho chuyển hướng, không chuyển khóa sang đích khác. Nguồn: https://developers.cloudflare.com/workers/runtime-apis/request/. Chỉ phục hồi lượt mới nhất đã chứng minh chưa gửi, lưu snapshot job/lease trước phục hồi; hai hồ sơ trước giữ nguyên. Không phát lại outbox/biên nhận nào. Bổ sung vùng trống phụ đề trên thẻ tin, không sửa mẫu giá vàng.


20:25 — API thật đã trả HTTP200. Bộ kiểm tra chặn lời đọc vì thêm số ngoài các dữ kiện đã đối chiếu. Bổ sung narrationPolicy=source-facts-template-v1: model viết tiêu đề/dữ kiện có trích đoạn, hệ thống ghép lời đọc từ đúng các dữ kiện đó và câu dẫn/miễn trừ cố định; không dùng đoạn lời đọc tự do của model. Dữ kiện vẫn phải qua kiểm tra trích đoạn/số liệu và model khác duyệt. Phản hồi gốc bị chặn giữ nguyên; chỉ chuẩn hóa trường hợp lỗi lời đọc đã xác định, không sửa dữ kiện thiếu chứng cứ. 101 kiểm thử liên quan đã qua.

