# Tin tức API và video local — nghiệm thu 29/11/2026

Luồng tin đã bật trên website chính và local worker. Bản tin thật đầu tiên đã có đủ 7 bước, video dọc 46 giây và biên nhận website, Facebook, Instagram, Threads, YouTube. Luồng giá vàng, sản phẩm, dữ liệu/công thức POS và các kết nối được giữ nguyên.

## Kết quả thật

Hồ sơ: `eec11c2bcd2fbd7b4ee1c15f9256a38b`. Nguồn chốt 16:57:39, xuất bản website 20:27:35 ngày 29/11/2026 sau khi sửa và nghiệm thu. Không coi đây là bằng chứng đã đăng đúng giờ 08:00 một ngày sau.

- Website: https://tiemvangkimbaolam.id.vn/tin-tuc/eec11c2bcd2fbd7b4ee1c15f9256a38b
- Facebook: https://www.facebook.com/reel/1538163684825170/
- Instagram: https://www.instagram.com/reel/DgU78VQOdoO/
- Threads: https://www.threads.com/@tiemvangkimbaolam.id.vn/post/DgU78vKOyS_
- YouTube: https://www.youtube.com/watch?v=rHj9eS3d2rE

Gemini 3.7 Flash viết dữ kiện; Gemini 3.6 Flash kiểm tra trong ngữ cảnh riêng, approved=true với từng dữ kiện. Đây là kiểm tra mô hình, không phải người duyệt độc lập. Groq hiện trả HTTP401: cần khóa hợp lệ nếu muốn sử dụng; luồng hiện chạy bằng Gemini. Không thay khóa hoặc tạo gói trả phí.

Video local: H.264/AAC, 1080×1920, 24fps, 46 giây, 1.078.980 bytes. Giọng Hoài My thật từ dịch vụ hiện có, phụ đề theo mốc chữ, hai thẻ dữ kiện local có nguồn/thời điểm/miễn trừ. Đã xem mẫu khung hình giây 5 và 26; phụ đề không che nguồn hay miền. Facebook hiển thị đúng Page và trạng thái Công khai; YouTube hiển thị đúng tên kênh, nội dung và thời lượng.

## Quy trình tự động

1. Cron hiện có khởi tạo điểm tin 08:00 giờ Việt Nam; theo dõi nguồn RSS mỗi 5 phút để nhận sự kiện thị trường mới. Việc xác minh, dựng và xử lý nền tảng diễn ra sau khi khởi tạo, phụ thuộc thời gian trả kết quả của dịch vụ. Không phát tin giả cho đủ lịch.
2. Chọn bài trong 24 giờ, tải ít nhất hai URL, lưu nội dung, hash, ngày từ RSS và thời điểm tải. Tiêu đề RSS chỉ là đầu mối. Tin sự kiện phải dẫn đúng bài sự kiện đã chọn.
3. API viết tiêu đề và 2–3 dữ kiện có trích đoạn liên tục tối đa 25 từ. Chặn số liệu ngoài trích đoạn. Hệ thống ghép lời đọc từ chính các dữ kiện đã kiểm tra và câu dẫn/miễn trừ cố định (`source-facts-template-v1`). Không dùng phần lời đọc tự do thêm dữ kiện của model.
4. Model khác phiên bản/ID đối chiếu toàn bộ nội dung với bài nguồn. Bị từ chối thì giữ lại, không xuất bản. Windows dựng hai thẻ local; máy kiểm tra hash đầu vào và tệp thật, rồi dựng giọng đọc, phụ đề và video.
5. Kênh đã chọn nhận video và caption/hashtag riêng. Zalo dùng ảnh theo khả năng OA. Kênh chưa nối được chuẩn bị sẵn; TikTok vẫn cần xem trước và đồng ý riêng từng video theo quy định nền tảng, chưa có biên nhận TikTok cho bản này.
6. Chỉ ghi thành công khi có biên nhận từng kênh. Kênh đang chờ kết quả được đối soát riêng, không chiếm mọi bản tin ngày sau. Không gửi lại mù các outbox chưa rõ kết quả.

## Phục hồi và bảo vệ

- Lane/index riêng `api-news` và migration 0006; hàng đợi Chrome cũ giữ nguyên, không tự nhận/đăng lại tin tồn khi đã chuyển API. Không thay hoặc xóa migration cũ.
- Chủ tiệm đã cho phép tối đa hai lượt văn bản mới theo hồ sơ gốc khi API mất phản hồi; giữ lease/kết quả cũ, đổi model, trần 24 lần gọi/ngày. Ngoại lệ này không áp dụng cho bài/video/outbox chưa rõ biên nhận.
- Sau ba lỗi dựng tin chưa có dấu vết xuất bản, worker giữ toàn bộ lượt trong `news-held`, server giữ attention/lease và chặn riêng bản tin đó; giá vàng vẫn nhận việc. Kết quả gửi lên mà mất ACK tiếp tục đối soát, không bị cơ chế này xóa.
- Bản tin chưa xuất bản quá 6 giờ được giữ để kiểm tra khi không có việc dựng/đăng đang chạy hoặc outbox. Không thay thời điểm cũ để giả tin mới.
- Không đổi auth, DNS, secrets, tài nguyên, cron, công thức hoặc dữ liệu POS. Cài đặt giá/sản phẩm trước và sau đối chiếu khớp; các module nguồn giá, lịch, mẫu giá, sản phẩm, giọng/phụ đề cũ và cấu hình Cloudflare khớp bản trước khi sửa. Bảng giá 19:30 cùng ngày vẫn có đủ biên nhận 4 kênh và website.

## Vận hành

Admin → Bản tin & Video → Tin tức hằng ngày · video local. Có trạng thái nguồn/API, từng bước, bản tin bị giữ và số biên nhận. Không cần chạy Chrome AI cho tin mới. Máy Windows cần bật, worker ẩn có kết nối và dịch vụ giọng đọc trả được âm thanh/mốc chữ. Edge TTS có thể bị giới hạn; không coi cài bộ giọng là đảm bảo dịch vụ luôn trả âm thanh.

Kết nối YouTube Google hiện vẫn giữ chế độ Testing và có rủi ro hết hạn quyền sau 7 ngày; không thay ứng dụng/quyền trong lượt sửa riêng tin này. TikTok còn cổng xác nhận theo nền tảng. Lịch 08:00 các ngày sau chưa được quan sát thực tế trong lần nghiệm thu này.

## Kiểm chứng và phục hồi mã

102 kiểm thử liên quan đã qua, gồm nguồn/số liệu, quyền Admin/CSRF, SQLite, cạnh tranh nhận việc, giữ lease, root retry cap, native worker recovery, quota, hồi quy giá/sản phẩm và runtime workerd thật. Một kiểm thử FFmpeg thật dùng giọng fixture cũng qua; tách biệt với video/giọng thật và các biên nhận ở trên.

Lỗi đầu tiên là `redirect:error` không được workerd hỗ trợ: Request bị từ chối trước khi gửi, không phải model xử lý chậm. Runtime thật tái hiện 0 request đi; đã sửa sang manual và từ chối 3xx, không chuyển khóa sang đích khác. Tài liệu: https://developers.cloudflare.com/workers/runtime-apis/request/. Snapshot job/lease trước phục hồi được giữ; chỉ lượt mới nhất đã chứng minh chưa gửi được phục hồi. Lời đọc đầu tiên có số ngoài dữ kiện cũng được giữ nguyên để đối chiếu trước khi chuẩn hóa và model khác kiểm tra.

Bộ source ZIP không chứa cấu hình/token/ledger/ảnh khách/dữ liệu POS đang chạy. Không dùng source để cài lại database hoặc tạo lại kết nối. Hoàn tác bằng commit mã trước đó; không xóa index/bản ghi mới và không phát lại công việc chưa rõ kết quả.