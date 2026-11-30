# Bộ tin tức tự động Kim Bảo Lâm — gold-newsroom-v1

Quy tắc này nằm trong mã chạy cron và được chốt vào hồ sơ từng tin mới; AI viết và AI kiểm tra đều nhận cùng quy tắc. Không cần Codex tới giờ gửi prompt. Windows local worker vẫn cần máy bật, có mạng và kết nối máy chủ để dựng video. Không đổi luồng bảng giá 08:00, 13:00, 19:30, sản phẩm, POS, tài khoản hay khóa. Publer/TikTok tự đăng vẫn tắt theo quyết định không trả phí.

## Nội dung theo dõi

| Nhóm | Nội dung | Quy tắc chính |
|---|---|---|
| Giá vàng | XAU/USD, biến động, chênh lệch trong/ngoài nước | Giá, đơn vị, thời điểm và nguồn phải rõ. Không thay giá POS bằng giá quốc tế. |
| Tiền tệ | Fed/FOMC, lãi suất, biên bản, phát biểu | Phát biểu/kỳ vọng không phải quyết định đã ban hành. |
| Lạm phát | CPI, PPI, PCE | Phân biệt lõi/toàn phần, tháng/năm, thực tế/dự báo/kỳ trước/điều chỉnh. |
| Kinh tế/việc làm | GDP quốc gia, việc làm, thất nghiệp, JOLTS | Không dùng dữ liệu bang/hạt để nói về toàn nước Mỹ. |
| USD/lợi suất | USD/VND, USD quốc tế, lợi suất trái phiếu | Ghi kỳ hạn, thời điểm; không đồng nhất DXY với USD/VND. |
| Rủi ro | Địa chính trị, thuế quan, trừng phạt, rủi ro tài chính | Chỉ chọn tin đã xác minh liên quan vàng; không đăng tin đồn/ảnh giả sự kiện. |
| Cung cầu vàng | Ngân hàng trung ương, ETF, nhu cầu, dự trữ | Nêu kỳ thống kê; báo cáo tháng/quý không phải giao dịch vừa xảy ra. |
| Việt Nam | Chính sách vàng, tỷ giá, dự thảo/quyết định | Ưu tiên nguồn ban hành, phân biệt dự thảo và văn bản có hiệu lực. |

Đây là phạm vi tuyển chọn, không phải cam kết phát hiện mọi tin trên Internet. Các đầu mối đang dùng: RSS kinh doanh/thế giới VnExpress, kinh doanh Tuổi Trẻ, Fed, BLS và BEA. Toàn bài phải tải được để đối chiếu trước khi viết. Chỉ có tiêu đề RSS chưa đủ để xuất bản.

## Lịch và điều kiện kích hoạt (giờ Việt Nam)

| Thể loại | Chuẩn bị/đăng | AI phải làm |
|---|---|---|
| Điểm tin sáng | 08:20 / từ 08:30 mỗi ngày | Chọn 2–3 dữ kiện mới quan trọng trong 24 giờ, điều cần theo dõi hôm nay. Thiếu nguồn thì giữ chờ. |
| Triển vọng tuần | Chủ nhật 17:50 / từ 18:00 | Tổng kết tuần, kịch bản tăng/giảm có điều kiện, yếu tố xác nhận, lịch 7 ngày tới đã đọc được. Không cam kết hướng giá. |
| Trước sự kiện | Bắt đầu trước 60 phút; cửa sổ nhận 20 phút | Giờ công bố đã xác minh, vì sao cần theo dõi, hai kịch bản; không bịa kết quả/dự báo đồng thuận. Hết hạn đúng giờ sự kiện. |
| Sau sự kiện | Kiểm tra mỗi 5 phút, tối đa 2 giờ sau lịch | Phải có bài phát hành chính thức đúng cơ quan/chủ đề, thời điểm không trước lịch. Không thấy kết quả thì không tự dựng. |
| Tin mới ảnh hưởng vàng | Kiểm tra mỗi 5 phút | Hai đầu mối khác tên miền cùng chủ đề, tải được hai bài đối chiếu, loại tin đã dùng. Hết hạn 2 giờ sau nhận. |
| Biến động vàng mạnh | Kiểm tra mỗi 5 phút | Biến động tuyệt đối từ 1% trong khoảng 30 phút hoặc 1,5% trong khoảng 2 giờ; mốc đầu lệch tối đa 2 phút. Dùng đúng chuỗi đã ghi nhận để dựng chart. Hết hạn 2 giờ. |

Giờ đăng là mốc sớm nhất, không phải bảo đảm hoàn tất đúng phút: kiểm tra nguồn, AI, ảnh, TTS, dựng video và nền tảng có thể chậm/lỗi. Tin cách bảng giá ít nhất cửa sổ đã chốt (15 phút trước, 20 phút sau); giãn giữa hai tin ít nhất 18 phút. Tối đa 6 hồ sơ tin mới/ngày, trong đó 3 tin đột xuất/biến động; hạn mức API văn bản 24 lần/ngày giữ nguyên. Không đăng dồn để bù tin quá hạn.

Lịch chính thức: [BLS](https://www.bls.gov/help/hlpiCAL.htm), [Fed](https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm), [BEA](https://www.bea.gov/news/schedule). Hỗ trợ CPI, PPI, việc làm, JOLTS, FOMC, PCE và GDP; đổi giờ Mỹ theo America/New_York rồi hiển thị giờ Việt Nam. Lịch đọc lại mỗi 6 giờ; lỗi một nguồn giữ phần đã xác minh tối đa 24 giờ, không tự suy lịch sau hạn đó. Lúc kiểm tra từ máy này BLS trả HTTP403; Fed và BEA đọc được. Trạng thái thực tế từng nguồn được lưu ở `news-watch/main` và `news-event-calendar/main`.

Tín hiệu giá chỉ dùng `history-world` tham khảo hiện có, giới hạn 28 điểm/130 phút, điểm cuối mới trong 10 phút, khoảng trống không quá 8 phút 45 giây. Thiếu chuỗi hoặc giá cũ không kích hoạt, không dựng nến/biểu đồ giả, không tự mua feed mới. Giãn tín hiệu giá 2 giờ. Chart/lời đọc dùng đúng mốc đầu/cuối của tín hiệu; nguyên nhân chưa xác định phải ghi rõ, không biến tương quan thành kết luận nhân quả.

## Quy trình tự động

1. Cron phát hiện lịch/đầu mối/tín hiệu; chốt loại tin, quy tắc, nguồn, giờ đăng/hết hạn và kênh đã nối. Mã hồ sơ ổn định chống tạo trùng.
2. Tải tối thiểu hai bài nguồn. Tin sự kiện phải có đúng bài đã chọn; tin đột xuất phải tải được hai tên miền cùng sự kiện. Lịch tương lai không chứng minh kết quả tương lai.
3. API AI viết 2–3 dữ kiện, mỗi dữ kiện có URL và trích đoạn; loại bỏ câu thêm không có bằng chứng. Triển vọng/trước sự kiện bắt buộc kịch bản tăng, giảm, điều cần theo dõi.
4. Model khác kiểm tra toàn văn nguồn, chủ thể, phủ định, số liệu, đơn vị, thời điểm và mức chắc chắn. Không đủ bằng chứng thì giữ nguyên hồ sơ/kết quả lỗi. Ngoại lệ tối đa hai lượt văn bản mới đã chốt vẫn giữ giới hạn; tin sự kiện quá hạn không tạo lại.
5. Worker chọn ảnh Openverse/Wikimedia có giấy phép/tác giả; cảnh nói biến động giá dùng chart cùng dữ kiện. Dựng nền trắng ngà–đồng, phóng ảnh/chuyển cảnh, giọng đọc và phụ đề bằng bộ dựng đã có. Không dùng Codex để tạo ảnh mỗi ngày.
6. Đăng bài website và video tới Facebook, Instagram, Threads, YouTube theo kết nối đã chốt; caption có nguồn/thời điểm, liên kết website. Kênh chưa nối không chặn các kênh đã nối. TikTok/Publer không được tự bật.
7. Chỉ báo đã đăng khi có receipt nền tảng. Hết hạn chặn mọi yêu cầu tạo bài/upload mới; lượt đã gửi chỉ đối soát đọc, lượt chưa rõ giữ checkpoint, không gửi lại. Không xóa hay viết lại các bản cũ.

## Bằng chứng và giới hạn

Xem `NEWS_EDITORIAL_VERIFICATION_20261130.json`. Kiểm thử SQLite/transport giả lập chứng minh các nhánh lịch, điều kiện nguồn, chống trùng, hết hạn và giữ luồng cũ; không thay cho biên nhận video mới thật. Bộ dựng local và bài đã đăng trước giữ nguyên. Không tạo bài thử công khai để nghiệm thu. Cần đối chiếu biên nhận ở lượt lịch/sự kiện thật tiếp theo để xác nhận toàn tuyến mới.
