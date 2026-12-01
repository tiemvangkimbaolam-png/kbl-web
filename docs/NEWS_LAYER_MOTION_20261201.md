# Hiệu ứng video tin — kbl-news-motion-4.0

Đã thay cách phóng nhẹ cả thẻ bằng các lớp chuyển động riêng trong `windows/news-motion-data.cjs` và `windows/news-layer-motion.cjs`. Chỉ áp dụng nhánh tin `api-local-news-v1` có `openverse-price-v1`; giá vàng và sản phẩm giữ bộ dựng cũ.

- Tiêu đề trượt vào và hiện dần; khung thương hiệu, thời điểm, nguồn và giấy phép giữ tọa độ ổn định.
- Ảnh minh họa trượt vào riêng. Không lặp hiệu ứng hiện ảnh khi cùng cảnh được chia thành nhiều đoạn, tránh sáng nháy ở chỗ nối.
- Dữ kiện/kịch bản xuất hiện từng dòng, có độ trễ giữa dòng; phụ đề vẫn dùng mốc chữ thật.
- Đường giá được mở dần từ trái sang phải trên raster tạo từ đúng các điểm đã chốt. Không dựng lại dữ liệu hoặc tạo giá trung gian; hai mốc rời vẫn chỉ là hai mốc, không biến thành đường giá giả.
- Chuyển cảnh ngữ cảnh bằng trượt trái/phải; cảnh biểu đồ chuyển mờ để giữ khả năng đọc trục và mốc dữ liệu. Việc vẽ biểu đồ tiếp tục xuyên các đoạn nhỏ, không bắt đầu lại mỗi đoạn.
- Dấu tiến trình dưới tiêu đề theo thời gian đọc của cảnh; đây không phải chỉ báo giá.

Màu trắng ngà–đồng, font, ảnh nguồn/tác giả/giấy phép, lời đọc và quy tắc duyệt giữ nguyên. Không tạo ảnh/video bằng dịch vụ trả phí mới. Không thêm nhạc hay âm thanh tự phát.

## Kiểm tra thật

Video mẫu dùng lại lời đọc, mốc chữ, dữ kiện và ảnh có giấy phép của tin đã có biên nhận `172d2aba18f4aa7b788919182cef4400`. Bản mẫu có nhãn **BẢN XEM THỬ · DỮ LIỆU LỊCH SỬ**, không đưa vào hàng đăng và không đăng lại bài cũ. File mẫu dài62,448giây, H2641080×1920 + AAC, khoảng2,7MB. Đây là thay đổi đồ họa/chuyển động theo mẫu; không phải làm người/vật trong ảnh tự chuyển động bằng mô hình sinh video.

Đã xem các khung lúc ảnh vào, ảnh ổn định, giữa/cuối biểu đồ và cảnh chữ. Kiểm tra pixel vùng đồ thị tại9/15/24giây ghi nhận số pixel đường màu đồng274/1664/7824, chứng minh có vẽ tiến triển. Sai khác trung bình vùng tiêu đề10/20giây khoảng1,17mức màu (nén video), ảnh qua chỗ chia cảnh khoảng0,40; không phóng/rung cả khung.20 kiểm thử liên quan, gồm2 lần render FFmpeg thật, và90 bài hồi quy giá/lịch/tin đã qua.

## Cài đặt và giữ dữ liệu

Đã kiểm tra rảnh, tạm giữ nhận việc dựng, chờ hết cửa sổ HTTP25giây rồi kiểm tra lại trước khi cài. Chỉ đổi hai file dựng tin tại `D:/KBL/LocalWorker`, giữ một bản source cũ để hoàn tác. Khởi động lại đúng tiến trình worker con do launcher quản lý; không đóng POS hay Chrome. Nhịp `render-next-at` cũ đã được khôi phục. Hai lượt trình duyệt attention cũ vẫn giữ nguyên.

Hash `render.cjs`, `KBL_WINDOWS.cjs`, `launcher.cjs`, `pos-relay.cjs` và cấu hình trước/sau giống nhau. Module mới và font/dữ liệu ảnh đối chiếu đúng nguồn. Signature toàn bộ môi trường khác source do xuống dòng CRLF của file phụ đề đã cài từ trước; nội dung chuẩn hóa giống nhau, không ghi đè file đó.

Worker2.2.1 đã phản hồi khỏe sau cài; bộ dựng mới là4.0. Hash phiên bản nằm trong khóa cache nên lượt tin mới không lấy nhầm video3.0. Video, manifest, lease và receipt cũ không bị sửa/xóa hay tự phát lại. Chưa quan sát receipt của lượt tin tự động mới sau nâng cấp; không dùng mẫu này làm bằng chứng đã đăng.

Phần nguồn BLS và các giới hạn của bộ tin tức trước đó vẫn là việc riêng chưa khép lại, xem `NEWS_EDITORIAL_20261130.md`. Không bật Publer hoặc TikTok tự đăng.
