# Đồng bộ cơ sở trên tab Chuộc mất giấy — 09/11/2026

Đã cài vào POS đang dùng tại D:/KBL/POS/KimBaoLam_POS_TichHop_20260818. Yêu cầu được đọc lại từ chat “Tiếp tục công việc”: cam kết mất giấy dùng thông tin cơ sở cầm đồ, không dùng tên/MST công ty vàng.

Phần xem trước và hàm in cam kết hiện đọc tên, địa chỉ, số điện thoại của liên1 trong khung Cầm Đồ. Tên mặc định: HỘ KINH DOANH CẦM ĐỒ NGUYỄN VĂN LÂM. Mỗi lần xem/in đọc lại nội dung hiện tại; không lưu đè cấu hình, phôi hoặc hồ sơ. Bỏ MST công ty vàng ghi cứng ở cam kết; chữ ký ghi “NGƯỜI KIỂM TRA”. Không sửa nội dung cam kết còn lại, số tiền hoặc điều kiện xác minh.

Mã thay đổi: chỉ hàm pawnLostDocHtml và thêm helper pawnLostBusinessInfo trong renderer.js. Bản cài và tệp nguồn đang có khác nhau từ trước; mỗi bản được vá độc lập để giữ nguyên mọi thay đổi ngoài phạm vi. Đối chiếu AST và phép khôi phục chứng minh từng byte ngoài hai hàm này giữ nguyên. pawn.html, công thức, bán hàng, đối chiếu, dữ liệu, website và local worker không đổi.

Đã cài khi POS đóng bình thường, không ép thoát. Archive sau cài: a283b192c2f14bf1e8150997c86a2a082d3268c677fd5b7d069b55f5b30b3aa9. Chỉ mục renderer.js được cập nhật; các chỉ mục khác và toàn bộ payload gốc được giữ nguyên. 47tệp cấp gốc khác không đổi, không ghi hồ sơ kinh doanh.

Kiểm tra:6ca tập trung (cơ sở hiện tại, đổi thông tin, chữ được escape, khung chưa sẵn sàng, khung bị chặn, dự phòng/typo),4kiểm tra nguồn POS hiện có đều đạt. Xem mẫu bằng đúng hàm in của bản cài với dữ liệu giả lập: đúng tên, không tràn một trangA4, có chữ ký. Chưa in máy in vật lý hoặc xác minh giao diện POS gốc bằng công cụ điều khiển; không dùng dữ liệu khách thật.

Hoàn tác: thoát POS bình thường rồi chạy work/pawn-lost-business-20261109/install.py --rollback trong workspace này. Header gốc và tệp renderer cũ được giữ riêng ở work; đã kiểm tra tái dựng đúng hash archive trước cài ccf43fac36c1e0844fe9cf2350f035a7f4aa795ac1985aa3045a9c900c9f26dc. Không giữ thêm archive400MB dư. Không đưa bản nguồn vận hành hoặc cấu hình bí mật vào ZIP/Git.

Ảnh thử: outputs/POS_CHUOC_MAT_GIAY_DONG_BO_CO_SO_20261109.jpg. Hồ sơ kiểm tra: docs/PAWN_LOST_BUSINESS_VERIFICATION_20261109.json. Nguồn duy trì đã ghép đúng phần thay đổi; gói nguồn đầy đủ outputs/KBL_MAU_WORKER_VA_KET_NOI_SOURCE.zip. Không phát hành website hoặc đẩy GitHub trong lượt sửa POS này.
