# Website Kim Bảo Lâm — bản thử hoàn thiện 09/11/2026

Đã áp dụng phần giữ lại theo bốn ảnh của chủ tiệm: tông trắng ngà–đồng/hồng đào toàn trang; bảng giá ba dòng bo góc và vạch đồng; giá thế giới, USD Vietcombank; thanh danh mục bám dưới đầu trang khi cuộn; chân trang đủ thông tin; nút AI, làm mới và lên đầu. XAU/USD, giá và / oz cùng một hàng ở mọi khổ đã thử. Điện thoại nhỏ cho tên loại vàng xuống hai dòng để không lấn giá.

Các phần còn lại giữ bản dựng gọn: đầu trang → giá → trang sức → dịch vụ → liên hệ. Không có màn chào chờ. Biểu đồ mở ngay dưới bảng giá theo nhu cầu; chat, thử trang sức và công cụ tiếp tục tải khi mở. Nút làm mới lấy lại danh mục, bảng giá và nguồn thế giới; không gửi lại công việc tự động. Danh mục gồm Nổi bật, Tất cả, Nhẫn, Dây, Mặt dây, Bông tai, Lắc tay, Vòng, Sản phẩm 999.9 / 980 và tìm mã hàng.

## Kiểm tra thực tế trên bản thử

- 383/383 kiểm tra đạt; build Cloudflare và kiểm tra kiểu phần web đạt. Có thêm một kiểm tra POS đã tồn tại trong nguồn chính được giữ nguyên. Không sửa công thức/dữ liệu POS, API, migrations, worker hay luồng đăng.
- Kiểm tra trình duyệt tại viewport 320/360/390/768/1024/1440px: không tràn ngang hoặc ô giá; XAU/USD một hàng. Đây là giả lập kích thước trình duyệt, chưa kiểm tra điện thoại vật lý.
- Mở/đóng AI, menu hỗ trợ, biểu đồ TradingView inline và tỷ giá USD; bấm làm mới, lên đầu; tìm KBL-KS3P4B, giữ SKU trong liên kết Zalo; thanh danh mục bám khi cuộn đều được kiểm tra. Không gửi tin tư vấn, ảnh khách hoặc đơn hàng thật.
- Lighthouse 13.6.0 cục bộ: hai lượt mobile hiệu năng 100, trợ năng 100, LCP 1.216–1.265s, CLS 0.000525; hai lượt desktop hiệu năng 96, trợ năng 100, LCP 1.358–1.359s, CLS 0.003580. **Không phải điểm PageSpeed của tên miền thật.** Bảng đo 04/11 thuộc bản thử trước; không dùng làm điểm hiện tại.
- Toàn repo còn lỗi kiểu có sẵn ở windows/remotion/src/Root.tsx:7 (TS2558); không thay mô-đun video để sửa lỗi ngoài phạm vi.

## Xem bản thử và giới hạn

Máy tính: http://127.0.0.1:18747/ — Điện thoại cùng Wi-Fi: http://192.168.1.9:18747/. Đã kiểm tra HTTP200 qua địa chỉ Wi-Fi từ máy này; chưa xác nhận từ điện thoại thật. Bản thử cần máy tính đang mở. Chỉ đọc, không dùng để gửi đơn hoặc đăng nhập Admin.

Giá của tiệm/danh mục trong bản thử là bản chụp công khai lúc08:27 ngày04/11, giữ đúng thời điểm và cảnh báo bản lưu; giá thế giới và USD đọc từ API hiện có. Không biến bản chụp thành giá giao dịch hiện tại. Khu nổi bật tiếp tục chờ ảnh đúng SKU: chủ xác nhận KBL-KA96VM là Nhẫn nhưng ảnh đang liên kết là dây chuyền; không đổi tên/giá, chuyển ảnh hoặc trưng bày sai ở khu nổi bật.

Website chính **chưa phát hành**: chủ đã yêu cầu xem trên điện thoại trước khi phát hành. Không đổi Cloudflare, DNS, bindings, tài khoản, khách hàng hoặc công việc đang chạy. Nguồn chính có thêm commit6cc16ac; tích hợp giao diện phải giữ nguyên các tệp không liên quan. Không đẩy GitHub public khi chưa có cho phép cụ thể.

Ảnh kiểm tra: outputs/KBL_WEB_DESKTOP_20261109.jpg, outputs/KBL_WEB_MOBILE_20261109.jpg, outputs/KBL_WEB_CHAN_TRANG_20261109.jpg. Gói nguồn đầy đủ: outputs/KBL_MAU_WORKER_VA_KET_NOI_SOURCE.zip (không chứa DB, bí mật, hồ sơ vận hành hoặc tệp ngoài ứng dụng).

Bằng chứng: docs/WEBSITE_REFINEMENT_VERIFICATION_20261109.json; số đo và log cục bộ tại work/website-rebuild-20261104/. Sau khi chủ xem/chốt: lưu phiên bản Worker đang chạy rồi phát hành bản đã kiểm tra, không đổi cấu hình dữ liệu; kiểm tra lại trên tên miền thật.
