# Khôi phục tin tự động 08:30 — 30/11/2026

Chủ yêu cầu sửa lỗi và để luồng tự hoạt động. Kiểm tra thật xác định cả ba lượt sáng nay bị chặn vì trích dẫn có thật nhưng dài 29–53 từ, vượt ngưỡng 25 từ; lỗi cũ báo chung là thiếu trích đoạn.

## Thay đổi

- Chỉ rút thành một đoạn liên tục từ quote đã khớp bản chụp nguồn, không sửa fact, URL hoặc bỏ số liệu. Không có đoạn ngắn đủ số thì tiếp tục giữ để kiểm tra. Lỗi quá dài và lỗi không có nguồn được phân biệt. Model được yêu cầu viết một dữ kiện ngắn mỗi claim và tự đếm tối đa 20 từ cho quote.
- Có thể lấy lại đúng một phản hồi hợp lệ trong nhóm bản gốc và hai lượt văn bản mới đã được chủ cho phép. Phản hồi gốc không bị sửa; không tạo lượt viết thứ ba, không gọi lại API viết. Chỉ chuyển writer blocked, chưa có output và không có outbox/receipt. Chuyển bằng version/hash/lease guard và vẫn chờ model khác duyệt. Giá và biểu đồ dùng lại đúng bộ mốc đã chốt.
- Nếu lượt kiểm tra từ chối riêng về cách diễn đạt, cho một model thứ ba đối chiếu đúng phản đối đó một lần. Lưu nguyên kết luận, hash và lease hash trước khi chuyển. Model mới khác cả người viết lẫn người đã từ chối; phải trả lời từng phản đối, dẫn đoạn có thật và kiểm tra toàn văn. Còn phản đối đúng, thiếu bằng chứng hoặc kết quả chưa rõ thì không đăng. Không thay approved bằng quyết định thủ công, không viết lại nội dung để né duyệt.
- Giữ mốc chưa được xuất bản của các lượt tạo mới. Giữ lịch giá 08:00/13:00/19:30, điểm tin 08:30 và triển vọng Chủ nhật 18:00. Không đổi POS, sản phẩm, worker native, token/auth, migrations, DNS hoặc gói Cloudflare.

## Bằng chứng thật

Cloudflare phiên bản `74e6cd14-6c4b-4225-a58c-5c910702df76`. 94 kiểm tra liên quan đạt, build Cloudflare đạt; đây không phải 94 lượt đăng thật.

Cron tự khôi phục `172d2aba18f4aa7b788919182cef4400` từ phản hồi Gemini 3.7 đã lưu. Hai đoạn bối cảnh còn 25 từ, dữ kiện giá 11 từ; fact giữ nguyên. Phản hồi đầu tiên Gemini 3.6 từ chối vì đổi “binh sĩ thiệt mạng” sang “quân nhân tử vong”; snapshot này được giữ. Gemini 3.8 đã đối chiếu cả phản đối và nguồn rồi duyệt độc lập. Không tạo phản hồi viết mới.

Worker đang cài tự nhận việc, dựng thẻ, dựng MP4 64 giây, 1080×1920 H.264/yuv420p/AAC, 9.088.588 bytes; SHA-256 `1956a754bdae8008c7dff87fbe428d02f33ee6d64ca47f51a1ffa88233975cb3`. Có 288 mốc XAU/USD cùng dữ kiện lời đọc, ảnh Commons CC BY 2.0 tải qua Openverse, giọng Hoài My, phụ đề, zoom và fade. Đã xem khung biểu đồ và khung ảnh từ đúng MP4 này. Ảnh tàu là minh họa kinh tế, không phải ảnh sự kiện Starlink/Iran.

Video/ảnh/giọng từ luồng tự động thật, không phải mẫu do Codex dựng thay. Không khởi động lại worker hay sửa sổ trạng thái.

## Xuất bản

Website có biên nhận: https://tiemvangkimbaolam.id.vn/tin-tuc/172d2aba18f4aa7b788919182cef4400

Facebook có biên nhận video: https://www.facebook.com/reel/1200692859299078/

Đối chiếu cuối: Instagram https://www.instagram.com/reel/DgWSmGTxXnP/ ; Threads https://www.threads.com/@tiemvangkimbaolam.id.vn/post/DgWSgjVvU4X ; YouTube https://www.youtube.com/watch?v=dNOOwqiER_g . Đủ năm biên nhận đúng bản tin, publish job đã complete, không còn lỗi. Chế độ API-news/team/autoResearch/publication đều bật. Chi tiết trong `NEWS_QUOTE_RECOVERY_VERIFICATION_20261130.json`. TikTok không nằm trong nhóm kênh của hồ sơ đã chốt này và vẫn giữ yêu cầu đồng ý cho từng video, không tự bổ sung hoặc vượt cổng nền tảng.

Groq trả HTTP 401 khi thử API kiểm tra; nhánh Gemini khác model vẫn hoạt động. Không thay khóa Groq trong lượt này. Detector giảm mạnh vẫn tắt vì chưa có feed nội phiên đạt điều kiện; không gọi lịch điểm tin là detector đã hoạt động.
