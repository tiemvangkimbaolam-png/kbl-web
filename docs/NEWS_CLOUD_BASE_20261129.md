# Bàn giao tin tức KBL

## Phiên bản và trạng thái

Nhánh làm việc local `codex/kbl-news-autonomy`, tách từ `kbl-web-moi` tại `6cc16ace2e39bf1c2130ded779343906afde574b`. Đọc và clone GitHub thành công. Commit này còn luồng tin cũ dùng Chrome/Gemini tạo ảnh, chưa có hợp đồng `api-local-news-v1` hay `windows/news-motion.cjs` được mô tả từ máy. Mặc định lịch giá trong nguồn GitHub cũng có mốc 19:00, khác lịch production 19:30 đã chốt. Bản này giữ nguyên luồng bảng giá và chỉ dùng mốc 19:30 để chặn tin đến quá gần giờ đăng giá. Không có checkout Windows đang vận hành hay bản ZIP tương ứng trong nguồn đã tìm được.

Đã viết bộ chuẩn bị tin chạy độc lập trên Node và ghép tương thích vào điểm dựng Windows, caption và trang nguồn tin trên nhánh GitHub. Chưa thay API-news trên hệ thống đang chạy, chưa nối API writer/reviewer bằng khóa thật, chưa tiến hành push, deploy, cài lịch dịch vụ hay đăng bài. Chưa có biên nhận nền tảng. Không có khóa, cấu hình vận hành, hồ sơ Chrome hoặc dữ liệu worker thực trong ZIP.

## Tin tự động

- Lịch theo giờ Việt Nam. Chuẩn bị trước tối đa 10 phút, chỉ giao từ 08:30 hằng ngày và 18:00 Chủ nhật. Bản trước Fed/CPI/việc làm đến khoảng 60 phút trước giờ công bố. Bản sau sự kiện đợi tin chính thức đúng ngày, đúng loại dữ liệu và qua giờ công bố. Lịch BLS xử lý DST Mỹ.
- Tin lớn cần cùng sự kiện từ hai nguồn độc lập và duyệt lại bằng model. Tin nhỏ vào bản tổng hợp. Hạn mức một bản đang xử lý mỗi vòng của runner, SQLite có chỉ mục để chống trùng theo lịch, nguồn và đợt sự kiện. Một lần thử lại được giới hạn cho lỗi tạm thời ở khâu biên tập/dựng trước gửi. Giao kết quả cách nhau ít nhất 18 phút và tránh khoảng 15 phút trước đến 20 phút sau các mốc giá 08:00, 13:00 và 19:30. Không quét D1 hay tự gửi lại lượt bàn giao chưa rõ.
- Tách model viết Gemini/Groq và model duyệt. Câu trích phải xuất hiện trong bằng chứng đã tải. Model duyệt kiểm tra số liệu, kỳ, kịch bản và phát ngôn trong toàn bài. Triển vọng nói điều kiện riêng cho chiều tăng/giảm. Tin giảm mạnh cần chuỗi giá còn mới, quyền sử dụng và tin cùng khoảng thời gian. Detector để tắt. Mức 1%/15 phút vẫn là đề nghị.
- Câu đọc xác nhận biến động giá lấy trực tiếp từ mốc số đã chọn. Chuỗi đủ điểm cho đường giá theo trục thời gian. Hai mốc dùng thẻ so sánh. Một mốc chỉ nêu giá xác minh. Thiếu chuỗi phù hợp sẽ dùng thẻ dữ kiện hoặc giữ câu khẳng định xu hướng. Không nội suy, đổi chiều hay dùng dữ liệu hiện tại thay cho một giai đoạn cũ.
- Cảnh kinh tế/vận tải tra Openverse bằng chủ đề ngắn, đối chiếu Commons CC0/PDM/CC BY, kiểm tra pixel bằng Gemini có khả năng xem ảnh nếu có cấu hình hợp lệ. Bộ tải chỉ cho máy chủ cố định, ghim địa chỉ công khai, chặn chuyển hướng, đường dẫn thoát thư mục và SVG. Ảnh nằm trong cache theo SHA-256, tối đa 7 MiB và 12 triệu pixel mỗi ảnh, 256 MiB cho cache. Hết hạn mức, ảnh sai chủ đề hoặc không xác minh được thì dùng thẻ dữ kiện. Ảnh tàu ghi rõ ảnh minh họa. Lưu tác giả, trang gốc, giấy phép và thay đổi cho video và caption/trang tin.
- Render cục bộ 1080×1920, H.264/yuv420p/AAC. Cắt theo mốc lời đọc, zoom nhẹ và chuyển mềm. Khóa hash của bộ hình, chuỗi giá, lời đọc, giọng và chữ ký renderer trước khi dùng cache. Video qua ffprobe rồi mới đổi tên ổn định; cache không rõ hash được giữ để đối chiếu.

## Chạy thử

Yêu cầu Node 22.13+ và FFmpeg/ffprobe có libx264, subtitles/libass. Sao chép `windows/news/config.example.json` ra ngoài source và điền ID các model sẵn có. Runner đọc `GEMINI_API_KEY` và/hoặc `GROQ_API_KEY` từ môi trường đang vận hành. Mục `voice` nhận `{"engine":"piper","python":"python3","model":"<đường dẫn tuyệt đối .onnx>"}`, với file `.onnx.json` cùng thư mục và Python có `piper-tts[alignment]==1.8.0`. Hoặc chọn `{"engine":"existing-edge"}` nếu máy đã có module giọng và đã được phép gửi lời đọc tới dịch vụ hiện có. Để tránh gửi lời đọc ra ngoài có thể dùng Piper.

```bash
node windows/news/runner.cjs /path/to/news.config.json --once
node windows/news/runner.cjs /path/to/news.config.json
node windows/news/preview.cjs docs/evidence/kbl-news-preview.json /path/to/news.config.json /path/to/local-preview
```

CLI chạy theo phút độc lập với chat. Gói đã duyệt và dựng nằm ở `ready/` dưới thư mục cấu hình `root`. Chạy một runner trên mỗi thư mục trạng thái. CLI mặc định chỉ chuẩn bị gói. Cấu hình thử có thể dùng `feed: null`. Khi có nguồn giá đã duyệt, `feed` nhận `file`, `allowedSourceUrl`, `usePermitted: true` và `rightsNote`. JSON nguồn phải có `instrument`, `unit`, `source`, `sourceUrl`, `usePermitted`, `intervalMs`, `asOf` và `points: [{at,value,sourceUrl?}]`. Thời gian theo epoch milliseconds. Không dùng feed PNG, ảnh chụp hay lưu lượng giá từ POS để bật detector.

## Điểm ghép production còn mở

Đối chiếu với file API-news và renderer Windows đang chạy trước khi áp dụng. `bundleToJob()` tạo `story.newsMediaVersion=1`, `story.newsMedia`, `outputs.write` và credit. Mã tích hợp cần dùng `createRunner(config, { existingPipeline })` để giao gói theo id cố định vào API-news có sẵn. Adapter phải chuyển ảnh theo hash sang `newsMediaRoot` của worker hoặc đóng gói qua transport có sẵn. Đầu vào renderer trên nhánh này giữ xác minh hai thẻ nguồn và upload qua bridge hiện có. Chỉ đánh dấu hồ sơ tương lai sau khi ghép xong. Khi đó kiểm tra việc kế tiếp theo kênh, dùng gate đồng ý từng video TikTok và đọc receipt thật. Chỉ chuyển lịch tin cũ khi đã kiểm tra cutover trên đúng bản đang chạy. Handoff báo `accepted` chỉ là nhận hồ sơ, chưa phải đã đăng.

## Bằng chứng

- Video xem thử 24 giây. World Bank Pink Sheet, cột Gold ở bảng Monthly Prices, tháng 08–10/2026 lần lượt 4.411, 4.319 và 4.105 USD/oz. Đây là giá bình quân tháng về quá khứ. Có 80 mốc chữ do Piper trả từ số mẫu audio. Chạy FFmpeg thật trên Linux và xác minh codec, kích thước, thời lượng, hash và hình trích tại các cảnh.
- Giá và thời gian Fed/BLS trong video hoặc kiểm tra đọc nguồn công khai lấy từ nguồn trực tiếp. Tải feed Fed/EIA và feed/lịch BLS thật. Lượt gọi Openverse HTTPS thật trả 403, nên ảnh chỉ được kiểm tra bằng dữ liệu mô phỏng, cùng cơ chế fallback. Không đính ảnh ngoài vào mẫu.
- Bản xem thử dùng lời đọc soạn từ bảng dữ liệu, không gắn nhãn đã qua Gemini/Groq. TTS Edge cho script tin bị tự động chặn do egress nội dung chưa công bố. Mẫu sau đó dựng và kiểm tra bằng Piper local. Giọng Piper vi_VN-vais1000-medium, tập VAIS-1000 theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Model card](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD)
- Model biên tập, detector, các nhánh Openverse, bridge và kết quả giao chưa rõ kiểm bằng fixture. Windows vật lý, AI bằng khóa production và biên nhận xã hội chưa được kiểm chứng. `docs/evidence/kbl-news-preview.json` giữ nguồn dữ liệu và thông số render.
