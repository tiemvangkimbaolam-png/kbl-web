# TikTok qua Publer — đang hoàn thiện kết nối

Mục tiêu: worker hiện có tự dựng MP4, website chuyển video đã duyệt sang Publer, Publer đăng đúng TikTok của tiệm. Không đổi nguồn/lịch giá, POS, sản phẩm, tin hoặc các kênh Facebook/Instagram/Threads/YouTube đang hoạt động.

## Phần đã chuẩn bị

- Admin `/api/admin/publication-publer`: chỉ chủ tiệm được đọc/lưu cấu hình. API key lưu mã hóa bằng khóa social đang có, không xuất lại hoặc ghi log. Lưu và kiểm tra khóa không bật đăng.
- Khối Publer tại màn Kết nối: chọn đúng tài khoản, xác nhận công khai/AI/quảng bá chính tiệm, bật hoặc tạm tắt.
- Nhánh cron riêng đọc video local mới sau mốc bật; giá tối đa 5 phút trước lần gửi đăng, tin/sản phẩm tối đa 24 giờ. Kiểm tra lại sản phẩm và ảnh trước gửi. Không thay bản đã chốt hoặc đăng dồn lịch cũ.
- Chặn bật nếu Direct Post cũ còn lượt chưa rõ kết quả. Không cấp xác nhận hộ cho các lượt cũ. Khóa chống hai cron xử lý đồng thời.
- Tải video lên Publer qua API chính thức, không dùng trình duyệt để giả thao tác nền tảng. Nhãn AI và quảng bá chính tiệm; không khai hợp tác trả phí, không dùng chế độ nhắc đăng.
- Ghi checkpoint trước upload/publish. Mất phản hồi giữ nguyên lượt, chỉ đối soát bằng caption/mã riêng/tài khoản. Chỉ ghi receipt khi API trả bài đã xuất bản và permalink TikTok đúng dạng; `job_id` hay hoàn thành upload chưa phải đã đăng.
- Giữ video đang chờ và phục hồi receipt nếu máy chủ dừng giữa checkpoint xác minh và ghi receipt. Không gửi lại nội dung.

## Kiểm chứng

29 bài unit/integration liên quan và 88 bài hồi quy giá/tin/sản phẩm/lịch đã qua với transport giả lập và SQLite trong bộ nhớ. Các bài kiểm tra lưu mã hóa, quyền owner, chống trùng, giữ media và rollback nguyên tử receipt không phải biên nhận TikTok thật. Build Cloudflare cuối đã qua (exit 0). TypeScript toàn repo còn lỗi có sẵn ở `windows/remotion/src/Root.tsx:7` (generic của Composition); không sửa phần worker này trong phạm vi nối nhà cung cấp.

Đã quan sát TikTok Tiệm Vàng Kim Bảo Lâm hiện Connected trong Publer, account ID `6b0d42e3fa62366ebd3977c0`; đã lưu preset Everyone/Your brand/AI, tắt Duet/Stitch/paid partnership. Preset không tự áp dụng cho API; adapter truyền riêng từng trường. Publer vẫn là Free. Chưa nghiệm thu: khóa API Business thật, lưu cấu hình production, video TikTok thật và biên nhận. Không mua gói khi chưa chủ tiệm chốt chi phí.

## Nguồn giao thức

- https://publer.com/docs/getting-started/authentication.md
- https://publer.com/docs/api-reference/accounts.md
- https://publer.com/docs/posting/create-posts/media-handling.md
- https://publer.com/docs/posting/create-posts/publishing-methods/immediate-publishing.md
- https://publer.com/docs/posting/create-posts/content-types/platform-specific-formats/tiktok-video-and-multi-photo-posts.md
- https://publer.com/docs/api-reference/posts.md
- https://publer.com/plans

Buffer được khảo sát trước nhưng chưa chọn vì API tài liệu hiện chưa có trường own-brand promotion. Publer có `details.promotional` và `details.ai_generated`; API thuộc Business/Enterprise. Các kênh bổ sung đang được khảo sát, chưa coi là đã liên kết chỉ từ danh sách logo.

## Chốt của chủ tiệm — dừng phương án có phí

Ngày 30/11/2026, chủ tiệm xác nhận chỉ dùng miễn phí, không tiếp tục nếu mất phí. Đã thoát checkout; Billing thực tế hiện Publer Free, Status Free. Không nhập thẻ, không gửi đơn đăng ký dùng thử, không mua gói. API Business không được kích hoạt; không tạo/lưu API key và không bật nhánh đăng Publer. TikTok Connected trong Publer chưa phải tự đăng hoạt động.

Mã nguồn nhánh riêng đã phát hành ở version `76293a2d-0c80-4ff3-8b32-005a169db9e8`, mặc định tắt. Kiểm tra production: health HTTP200, Admin vô danh HTTP302 về Cloudflare Access; truy vấn giới hạn có 0 config/0 delivery, 2 rows_read/0 rows_written. Không có biên nhận TikTok thật. Google/Pinterest/Telegram chưa hoàn tất; adapter bổ sung chưa triển khai. Giữ nguyên các luồng hiện có, không tự chuyển sang nhà cung cấp trả phí khác.
