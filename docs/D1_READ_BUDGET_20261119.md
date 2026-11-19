# Giảm lượng đọc D1 — 19/11/2026

## Nguyên nhân thực tế

Ảnh cảnh báo của chủ ghi 94% giới hạn Free 5.000.000 rows_read/ngày. Đây là số dòng SQLite đã đọc, không phải số người truy cập. D1 Insights 24 giờ của đúng kbl-web-moi-db cho thấy ba truy vấn tìm đầu hàng đợi chiếm 4.209.246 dòng đọc:

| Luồng | Lượt truy vấn trong cửa sổ 24 giờ | Tổng dòng đọc |
| --- | ---: | ---: |
| Tin tức | 5.237 | 1.598.820 |
| Giá vàng | 4.795 | 1.560.945 |
| Sản phẩm | 4.890 | 1.049.481 |

Cửa sổ Insights 24 giờ không đồng nhất với ngày quota UTC. Không suy các số trên thành tổng mức sử dụng trong ngày hoặc số khách truy cập. Tại lúc kiểm tra có 112 bản tin giá đã đăng, 9 bản được giữ để đối chiếu, 94 bản tin chưa xong; không xóa hay giải phóng các bản đang giữ.

## Thay đổi đã áp dụng

- Chia truy vấn đầu hàng đợi thành hai nhánh: bản đang làm qua index theo luồng/thứ tự; bản đã lên website nhưng còn việc đăng qua index job publish chưa xong. Mỗi nhánh chỉ trả ứng viên đầu. Giữ thứ tự ưu tiên market-impact, daily-digest, thời gian, ID và toàn bộ điều kiện biên nhận cũ.
- Dùng CROSS JOIN với index chỉ rõ để SQLite không đảo lại thành quét mọi bản đã đăng. Phép đo đầu tiên phát hiện planner vẫn quét lịch sử; đã sửa trước khi triển khai.
- Migration mới 0005 chỉ thêm bốn index: story_active_lane_order, jobs_publish_unfinished, jobs_queued_stage và gold_awaiting_expiry. Không sửa migration cũ, dữ liệu, lease, trạng thái công việc hoặc snapshot.
- Nhịp cron mỗi phút, giá POS/nguồn dự phòng, nhịp trình duyệt/worker, công thức, lịch xuất bản, quyền truy cập và giao diện giữ nguyên. Không bật gói trả phí hoặc đổi DNS.

## Bằng chứng

109 kiểm thử runtime phù hợp đã qua, gồm dữ liệu giả SQLite/Miniflare, so sánh kết quả cũ/mới, các trạng thái chờ biên nhận/mất liên lạc, tách luồng, lịch giá, cache/riêng tư và khôi phục API. Build Cloudflare thành công. Đây là kiểm thử và tự rà soát, không gọi là duyệt độc lập.

| Truy vấn | D1 thật trước | D1 thật sau | Kết quả chọn việc |
| --- | ---: | ---: | --- |
| Giá vàng | 329 | 3 | Giống nhau |
| Sản phẩm | 217 | 3 | Giống nhau |
| Tin tức | 310 | 4 | Giống nhau |

Đo thực tế lúc 17:04:17 giờ Việt Nam ngày 19/11. Tổng ba phép đọc giảm 856 → 10 dòng (98,83%). Đây là mức giảm của ba truy vấn, không phải mức giảm đã đo của toàn bộ tài khoản trong 24 giờ. Không hứa không bao giờ chạm quota nếu lưu lượng hoặc dữ liệu thay đổi.

- Version trước: 8b96099f-e15e-4a05-b666-20981c1fcd25.
- Version mới đã triển khai: 769f1ef5-ef18-4ecb-bacd-ada3f95f5942.
- Migration 0005 đã áp dụng thành công trước code; năm lệnh migration thực thi trong 15,65 ms theo Wrangler.
- /api/health: HTTP 200, database/files ready.
- /api/public/prices: HTTP 200, priceSource=pos, stale=false, sáu dòng giá; thời điểm giá nguồn 17:03:35 ngày 19/11 tại lượt kiểm tra đầu. Không gắn thời điểm mới vào giá cũ.
- Chi tiết máy đọc được: D1_READ_BUDGET_20261119.json.

## Vận hành và hoàn tác

Tiếp tục xem D1 Insights/Metrics sau một chu kỳ quota đầy đủ, không quét cả bảng hoặc bấm làm mới liên tục để kiểm tra. Hạn mức Free khởi động lại lúc 00:00 UTC, tức 07:00 giờ Việt Nam. Phần đã dùng trong ngày không được hoàn lại bởi bản sửa.

Nếu cần hoàn tác, dùng phiên bản Worker trước nêu trên qua công cụ Cloudflare thông thường. Giữ các index bổ sung; chúng không đổi nội dung dữ liệu và tương thích code cũ. Không drop index hoặc hủy công việc chỉ để làm giảm số thống kê.

Nguồn chính thức: https://developers.cloudflare.com/d1/platform/pricing/ và https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/ .
