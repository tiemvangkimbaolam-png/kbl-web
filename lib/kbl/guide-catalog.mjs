export const GUIDE_POLICY = 'local-guide-v1';
export const GUIDE_SCHEDULE_POLICY = 'evening-19h-gold16h-v2';
export const GUIDE_DEFAULT_TIMES = ['19:00'];

export const GUIDE_TOPICS = [
  {
    slug: 'doc-tuoi-vang-tren-tem',
    title: 'Cách đọc tuổi vàng trên tem',
    eyebrow: 'CẨM NANG NGÀNH VÀNG · KIM BẢO LÂM',
    preferredCategories: ['nhan', 'day-chuyen', 'lac-vong'],
    summary: 'Giải mã ý nghĩa các con số 999.9, 980, 750, 680, 610 trên tem trang sức theo chuẩn TCCS 01:2026/KBL để chọn đúng tuổi vàng cho tích trữ hoặc đeo hằng ngày.',
    layout: 'purity-tag',
    scenes: [
      {
        badge: 'PHẦN 1  ·  THẮC MẮC KHI MUA VÀNG',
        heading: 'CON SỐ TRÊN TEM NGHĨA LÀ GÌ?',
        sub: 'Hiểu đúng trong ít giây để chọn vàng chuẩn nhu cầu',
        chips: [['999.9', 'Vàng 24K'], ['980', 'Vàng 98%'], ['750', 'Vàng 18K'], ['610', 'Vàng Tây']],
        text: 'Đi mua vàng, chắc hẳn bạn từng thấy trên tem ghi 999.9, 980, 750 hay 610. Vậy những con số này nói lên điều gì?'
      },
      {
        badge: 'PHẦN 2  ·  CÁCH ĐỌC TEM CHUẨN TCCS',
        heading: 'GIẢI MÃ TEM TRANG SỨC TCCS 01:2026/KBL',
        rows: [
          ['999.9', '99,99% vàng nguyên chất (24K)', 'Tính theo phần nghìn: 999.9 phần vàng / 1.000 phần'],
          ['610', '61,0% vàng nguyên chất + 39% hợp kim quý', 'Tăng độ cứng cáp, sáng bóng và giữ chấu đá bền chắc'],
          ['TCCS', 'Đủ 8 mức chuẩn tại Kim Bảo Lâm', '999.9 · 999.0 · 995 · 990 · 980 · 750 · 680 · 610']
        ],
        text: 'Đó chính là hàm lượng vàng nguyên chất tính theo phần nghìn. Ví dụ 999.9 là vàng 24K đạt 99,99% vàng ròng, còn 610 chứa 61% vàng kết hợp hợp kim để tăng độ cứng.'
      },
      {
        badge: 'PHẦN 3  ·  CHỌN TUỔI VÀNG ĐÚNG NHU CẦU',
        heading: 'SO SÁNH VÀNG TA & VÀNG TÂY',
        compare: {
          leftTitle: 'NHÓM VÀNG TA / CAO TUỔI',
          leftCodes: '999.9 · 990 · 980',
          leftPoints: ['Hàm lượng vàng ròng 98% – 99,99%', 'Ánh vàng đậm truyền thống, chất vàng mềm', 'Tối ưu: Tích trữ, nhẫn trơn, quà cưới'],
          rightTitle: 'NHÓM VÀNG TÂY TRANG SỨC',
          rightCodes: '750 · 680 · 610',
          rightPoints: ['Cứng cáp, ít móp méo khi đeo hằng ngày', 'Tối ưu: Dây có mặt, nhẫn đính đá, bông tai']
        },
        text: 'Nếu mua tích trữ hoặc nhẫn trơn, quà cưới, bạn nên ưu tiên vàng 999.9 hoặc 980. Còn khi chọn dây có mặt, nhẫn đính đá đeo hằng ngày, vàng Tây 750, 680 và 610 sẽ giữ chấu đá chắc và bền dáng hơn.'
      },
      {
        badge: 'PHẦN 4  ·  MẸO MUA & THU ĐỔI MINH BẠCH',
        heading: 'MUA ĐÚNG TUỔI · ĐỔI BÙ MINH BẠCH',
        checklist: [
          'Xem rõ HLV & KL Vàng đã trừ đá trên tem sản phẩm',
          'Chọn đúng tuổi vàng: 999.9 / 980 tích trữ — 750 / 680 / 610 đeo đẹp bền',
          'Giữ Giấy Đảm Bảo & Tem để thu đổi nhanh, rõ ràng tại tiệm'
        ],
        text: 'Mẹo nhỏ khi mua vàng: hãy kiểm tra rõ hàm lượng vàng, khối lượng vàng trừ đá trên tem và giữ lại giấy đảm bảo của Tiệm Vàng Kim Bảo Lâm để luôn được hỗ trợ thu đổi minh bạch nhất.'
      }
    ]
  },
  {
    slug: 'giu-vang-tay-sang-bong',
    title: 'Mẹo giữ vàng Tây luôn sáng bóng',
    eyebrow: 'MẸO BẢO QUẢN TRANG SỨC · KIM BẢO LÂM',
    preferredCategories: ['day-chuyen', 'bong-tai', 'nhan'],
    summary: 'Vì sao trang sức vàng Tây 610, 680, 750 đeo lâu có thể giảm độ bóng và 3 bước làm sạch an toàn ngay tại nhà giúp món trang sức luôn rực rỡ.',
    layout: 'cards',
    scenes: [
      {
        badge: 'PHẦN 1  ·  VÌ SAO TRANG SỨC GIẢM ĐỘ BÓNG?',
        heading: 'VÀNG TÂY XỈN MÀU DO ĐÂU?',
        sub: 'Hiểu đúng tính chất kim hoàn để giữ trang sức bền đẹp như mới',
        chips: [['Nước hoa', 'Bám bề mặt'], ['Mồ hôi', 'Mờ ánh kim'], ['Xà phòng', 'Đọng khe đá'], ['Va chạm', 'Xước dăm']],
        text: 'Nhiều khách thắc mắc vì sao nhẫn hay dây chuyền vàng Tây 610, 750 đeo một thời gian lại bớt lấp lánh hơn lúc mới mua?'
      },
      {
        badge: 'PHẦN 2  ·  NGUYÊN NHÂN THỰC TẾ',
        heading: 'LỚP MÀNG MỎNG TỪ HÓA CHẤT SINH HOẠT',
        rows: [
          ['Hợp kim', '39% – 25% hợp kim quý trong vàng 610 / 750', 'Giúp trang sức cứng chắc nhưng nhạy với clo, lưu huỳnh, mỹ phẩm'],
          ['Khe đá', 'Bụi mịn & kem dưỡng bám dưới đáy viên đá', 'Làm ánh sáng khó phản xạ khiến đá nhìn tối màu tạm thời'],
          ['An tâm', 'Chất vàng bên trong hoàn toàn không mất tuổi', 'Chỉ cần vệ sinh đúng cách là lấy lại độ bóng sáng ban đầu']
        ],
        text: 'Thực tế chất vàng không hề giảm tuổi, mà do phần hợp kim tạo độ cứng tiếp xúc với nước hoa, mỹ phẩm và mồ hôi tạo lớp màng mờ bên ngoài khe đá.'
      },
      {
        badge: 'PHẦN 3  ·  CÁCH LÀM SÁNG TẠI NHÀ',
        heading: 'RỬA SÁNG AN TOÀN TRONG 5 PHÚT',
        compare: {
          leftTitle: 'NÊN LÀM TẠI NHÀ',
          leftCodes: 'Nước ấm · Khăn mềm',
          leftPoints: ['Ngâm nước ấm pha chút nước rửa chén dịu nhẹ 5 phút', 'Dùng cọ lông thật mềm lướt nhẹ dưới chân chấu đá', 'Thấm khô bằng khăn bông mềm không xơ'],
          rightTitle: 'TUYỆT ĐỐI TRÁNH',
          rightCodes: 'Thuốc tẩy · Bàn chải cứng',
          rightPoints: ['Không ngâm nước tẩy Javel hoặc hóa chất mạnh', 'Đeo trang sức sau khi đã xịt nước hoa, keo tóc']
        },
        text: 'Tại nhà, bạn chỉ cần ngâm trang sức trong nước ấm pha một giọt nước rửa chén loãng khoảng 5 phút, dùng cọ mềm chải nhẹ khe đá rồi thấm khô bằng khăn mềm.'
      },
      {
        badge: 'PHẦN 4  ·  CHĂM SÓC ĐỊNH KỲ TẠI TIỆM',
        heading: 'BẢO QUẢN ĐÚNG · SÁNG ĐẸP DÀI LÂU',
        checklist: [
          'Tháo trang sức khi bơi hồ bơi clo, tập nặng hoặc tiếp xúc hóa chất tẩy',
          'Cất từng món vào hộp nhung hoặc ngăn vải riêng để tránh cọ xước nhau',
          'Ghé Tiệm Vàng Kim Bảo Lâm để được kiểm tra chấu đá & rung siêu âm làm sáng'
        ],
        text: 'Nhớ tháo trang sức khi tiếp xúc chất tẩy mạnh, cất riêng trong hộp nhung và định kỳ mang ghé Tiệm Vàng Kim Bảo Lâm để kiểm tra chấu đá, làm sạch chuyên sâu hoàn toàn yên tâm.'
      }
    ]
  },
  {
    slug: 'ky-hieu-c-p-gp-gf-tren-tem',
    title: 'Ý nghĩa ký hiệu C, P, G.P, G.F trên tem',
    eyebrow: 'TIÊU CHUẨN TCCS 01:2026/KBL · KIM BẢO LÂM',
    preferredCategories: ['lac-vong', 'nhan', 'bong-tai'],
    summary: 'Hướng dẫn khách hàng nhận biết nhanh các ký hiệu đặc tính kỹ thuật C, P, G.P, G.F và ký hiệu nhóm sản phẩm trên tem vàng theo chuẩn TCCS 01:2026/KBL.',
    layout: 'cards',
    scenes: [
      {
        badge: 'PHẦN 1  ·  KÝ HIỆU ĐẶC BIỆT TRÊN TEM',
        heading: 'CHỮ C, P, G.P, G.F LÀ GÌ?',
        sub: 'Minh bạch thông tin kỹ thuật theo chuẩn TCCS 01:2026/KBL',
        chips: [['C', 'Gắn kết'], ['P', 'Bột lấp đầy'], ['G.P', 'Phủ vàng'], ['G.F', 'Bọc vàng']],
        text: 'Ngoài tuổi vàng và trọng lượng, trên tem trang sức chuẩn quy định đôi khi có thêm chữ C, P, G.P hoặc G.F. Bạn đã biết ý nghĩa của chúng chưa?'
      },
      {
        badge: 'PHẦN 2  ·  GIẢI MÃ TỪNG KÝ HIỆU',
        heading: 'QUY ĐỊNH RÕ TRONG TCCS 01:2026/KBL',
        rows: [
          ['C & P', 'C: Có chất gắn kết  ·  P: Có bột lấp đầy', 'Thường gặp ở kiềng, vòng rỗng cần tăng độ cứng chống móp; đã trừ khỏi KL vàng'],
          ['G.P', 'Gold Plated — Sản phẩm mạ hoặc phủ vàng', 'Lớp vàng phủ bề mặt tạo thẩm mỹ theo công bố nhà sản xuất'],
          ['G.F', 'Gold Filled — Sản phẩm bọc vàng', 'Lớp vàng bọc cơ học dày hơn mạ thông thường']
        ],
        text: 'Theo tiêu chuẩn cơ sở, chữ C là sản phẩm có dùng keo hoặc chất gắn kết, chữ P là có bột lấp đầy bên trong lòng kiềng, vòng để chống móp méo, phần này đều được trừ riêng khỏi khối lượng vàng.'
      },
      {
        badge: 'PHẦN 3  ·  KÝ HIỆU NHÓM TRANG SỨC',
        heading: 'ĐỌC NHANH MÃ NHÓM SẢN PHẨM',
        compare: {
          leftTitle: 'NHÓM ĐEO TAY & CỔ',
          leftCodes: 'N · D · M · V · K · L · X',
          leftPoints: ['N: Nhẫn  ·  D: Dây chuyền  ·  M: Mặt dây', 'V: Vòng tay  ·  K: Kiềng cổ  ·  V/K: Vòng kiềng', 'L: Lắc tay  ·  X: Ximen nhiều chiếc'],
          rightTitle: 'NHÓM BỘ & ĐẶC TRƯNG',
          rightCodes: 'B · TB · MN',
          rightPoints: ['B: Bông tai  ·  TB: Trang sức bộ đồng điệu', 'MN: Mỹ nghệ kim hoàn trưng bày & quà tặng']
        },
        text: 'Còn G.P là phủ vàng, G.F là bọc vàng. Ngoài ra các chữ N, D, M, V, K, L, B giúp nhận diện nhanh nhóm nhẫn, dây, mặt, vòng, kiềng, lắc và bông tai trên hệ thống.'
      },
      {
        badge: 'PHẦN 4  ·  QUYỀN LỢI KHÁCH HÀNG',
        heading: 'TEM RÕ RÀNG · AN TÂM TUYỆT ĐỐI',
        checklist: [
          'Mọi thành phần phi kim loại (đá, keo C, bột P) đều tách bạch khỏi KL Vàng',
          'Tem in sắc nét kèm mã QR đối chiếu đúng hồ sơ món hàng tại quầy',
          'Tư vấn minh bạch từng ký hiệu trước khi khách quyết định tại Kim Bảo Lâm'
        ],
        text: 'Nhờ niêm yết minh bạch từng ký hiệu theo chuẩn TCCS 01:2026/KBL, quý khách mua sắm tại Tiệm Vàng Kim Bảo Lâm luôn nắm rõ giá trị thực của từng phân vàng trên sản phẩm.'
      }
    ]
  },
  {
    slug: 'cach-do-ni-nhan-tai-nha',
    title: 'Mẹo đo ni nhẫn chuẩn tại nhà',
    eyebrow: 'MẸO CHỌN TRANG SỨC · KIM BẢO LÂM',
    preferredCategories: ['nhan', 'lac-vong', 'day-chuyen'],
    summary: 'Hướng dẫn tự đo cỡ nhẫn tại nhà bằng mảnh giấy nhỏ trong 1 phút, không lo rộng tuột hay chật khớp tay khi chọn mẫu online.',
    layout: 'cards',
    scenes: [
      {
        badge: 'PHẦN 1  ·  CHỌN NHẪN ONLINE VỪA KHÍT',
        heading: 'LÀM SAO BIẾT ĐÚNG NI NHẪN?',
        sub: 'Chỉ cần 1 dải giấy nhỏ và cây thước kẻ sẵn có ở nhà',
        chips: [['Bước 1', 'Quấn giấy'], ['Bước 2', 'Đánh dấu'], ['Bước 3', 'Đo số mm'], ['Bước 4', 'Trừ khớp']],
        text: 'Thích một mẫu nhẫn trên web tiệm nhưng chưa rõ ni tay của mình số mấy? Bạn hoàn toàn có thể tự đo chuẩn tại nhà chỉ trong 1 phút.'
      },
      {
        badge: 'PHẦN 2  ·  2 CÁCH ĐO CHÍNH XÁC NHẤT',
        heading: 'ĐO NHẪN ĐANG ĐEO HOẶC ĐO NGÓN TAY',
        rows: [
          ['Cách 1', 'Đo lòng trong chiếc nhẫn cũ vừa tay nhất', 'Đặt thước ngang chính giữa lòng trong nhẫn, đọc số milimet đường kính'],
          ['Cách 2', 'Quấn dải giấy bản rộng 5mm quanh gốc ngón tay', 'Đánh dấu điểm giao nhau, trải phẳng đo chiều dài rồi chia cho 3,14'],
          ['Khớp to', 'Nếu đốt giữa ngón tay lớn hơn gốc ngón', 'Đo cả chu vi đốt ngón rồi lấy mức trung bình để đeo vào không cấn']
        ],
        text: 'Nhanh nhất là đo đường kính lòng trong chiếc nhẫn bạn đang đeo vừa. Nếu chưa có nhẫn mẫu, hãy quấn một dải giấy nhỏ vừa sát gốc ngón tay, đánh dấu điểm chạm rồi đo chiều dài bằng milimet.'
      },
      {
        badge: 'PHẦN 3  ·  THỜI ĐIỂM ĐO KHÔNG BỊ LỆCH',
        heading: 'LƯU Ý NHIỆT ĐỘ & BẢN NHẪN',
        compare: {
          leftTitle: 'THỜI ĐIỂM ĐO CHUẨN',
          leftCodes: 'Chiều tối · Tay thư giãn',
          leftPoints: ['Đo vào cuối chiều khi kích thước ngón tay ổn định nhất', 'Không đo lúc sáng mới ngủ dậy hoặc khi tay đang quá lạnh', 'Đo lại 2 lần để chắc chắn kết quả đồng nhất'],
          rightTitle: 'ĐỘ RỘNG BẢN NHẪN',
          rightCodes: 'Bản mảnh vs Bản dày',
          rightPoints: ['Nhẫn nữ bản mảnh: lấy đúng số đo vừa sát', 'Nhẫn nam hoặc nhẫn bản to: cộng thêm nửa ni để đeo êm']
        },
        text: 'Lưu ý nên đo vào buổi chiều tối khi ngón tay ổn định nhiệt độ. Với nhẫn nam hoặc nhẫn bản dày, bạn nên nhích thêm nửa ni để khi nắm tay luôn thoải mái.'
      },
      {
        badge: 'PHẦN 4  ·  HỖ TRỢ TƯ VẤN TẬN TÂM',
        heading: 'GỬI SỐ ĐO · TIỆM CHỌN ĐÚNG NI',
        checklist: [
          'Chụp lại vạch thước milimet gửi tin nhắn để thợ tiệm quy đổi ni chuẩn',
          'Kiểm tra dáng nhẫn nam, nhẫn nữ, nhẫn cặp thực tế đang sẵn tại tủ',
          'Hỗ trợ chỉnh ni chuyên nghiệp, giữ nguyên phom đẹp tại Kim Bảo Lâm'
        ],
        text: 'Bạn chỉ cần gửi số milimet vừa đo được, đội ngũ Tiệm Vàng Kim Bảo Lâm sẽ quy đổi đúng ni nhẫn chuẩn Việt Nam và tư vấn mẫu vừa vặn nhất với bàn tay bạn.'
      }
    ]
  },
  {
    slug: 'phan-biet-luong-chi-phan-ly',
    title: 'Cách tính Lượng – Chỉ – Phân – Ly & KL trừ đá',
    eyebrow: 'KIẾN THỨC NGÀNH VÀNG · KIM BẢO LÂM',
    preferredCategories: ['nhan', 'day-chuyen', 'bong-tai'],
    summary: 'Nắm vững bảng quy đổi Lượng – Chỉ – Phân – Ly truyền thống Việt Nam và cách tách bạch Khối lượng Tịnh, Khối lượng Đá, Khối lượng Vàng khi tính tiền.',
    layout: 'cards',
    scenes: [
      {
        badge: 'PHẦN 1  ·  ĐƠN VỊ CÂN VÀNG VIỆT NAM',
        heading: '1 CHỈ BẰNG BAO NHIÊU PHÂN, LY?',
        sub: 'Quy đổi nhẩm cực nhanh ngay tại quầy giao dịch',
        chips: [['1 Lượng', '= 10 Chỉ'], ['1 Chỉ', '= 10 Phân'], ['1 Phân', '= 10 Ly'], ['1 Chỉ', '= 3,75g']],
        text: 'Khi xem tem vàng thấy ghi 1 chỉ 4 phân 8 ly hay 148 ly, làm sao nhẩm nhanh ra số tiền? Hãy nhớ quy tắc mười đơn vị cực kỳ đơn giản của ngành vàng Việt Nam.'
      },
      {
        badge: 'PHẦN 2  ·  QUY ĐỔI & TRỪ ĐÁ MINH BẠCH',
        heading: 'TÁCH BẠCH KL TỊNH – KL ĐÁ – KL VÀNG',
        rows: [
          ['Hệ 10', '1 Cây (Lượng) = 10 Chỉ = 100 Phân = 1.000 Ly', 'Ví dụ 148 ly chính là 1 chỉ 4 phân 8 ly, tức 1,48 chỉ vàng'],
          ['KL Tịnh', 'Tổng khối lượng cả vàng lẫn đá đính trên món hàng', 'Cân trực tiếp toàn bộ sản phẩm trên cân tiểu ly kiểm định'],
          ['KL Vàng', 'Bằng KL Tịnh trừ đi KL Đá / phụ liệu phi kim', 'Tiền vàng chỉ tính đúng trên phần KL Vàng thực tế này']
        ],
        text: 'Một lượng bằng mười chỉ, một chỉ bằng mười phân, và một phân bằng mười ly. Đặc biệt với trang sức đính đá, tiền vàng chỉ tính trên khối lượng vàng sau khi đã trừ toàn bộ khối lượng đá.'
      },
      {
        badge: 'PHẦN 3  ·  CÔNG THỨC TÍNH THÀNH TIỀN',
        heading: 'CÁCH NHẨM GIÁ MÓN TRANG SỨC',
        compare: {
          leftTitle: 'PHẦN GIÁ TRỊ VÀNG',
          leftCodes: 'KL Vàng (chỉ) × Giá bán/chỉ',
          leftPoints: ['Lấy đúng KL Vàng đã trừ đá nhân đơn giá niêm yết của tuổi vàng đó', 'Biến động theo bảng giá vàng tại thời điểm giao dịch', 'Là phần giá trị cốt lõi được giữ tuổi khi thu đổi'],
          rightTitle: 'PHẦN TIỀN CÔNG CHẾ TÁC',
          rightCodes: '+ Tiền công niêm yết trên tem',
          rightPoints: ['Chi phí chế tác, gắn chấu đá, xi mạ hoàn thiện thẩm mỹ', 'Ghi công khai trên từng con tem và hóa đơn bán hàng']
        },
        text: 'Công thức tính một món trang sức luôn gồm hai phần rõ ràng: lấy số chỉ vàng thực tế sau trừ đá nhân với đơn giá bán ra của tuổi vàng đó, rồi cộng với tiền công chế tác ghi trên tem.'
      },
      {
        badge: 'PHẦN 4  ·  CAM KẾT TẠI KIM BẢO LÂM',
        heading: 'CÂN ĐÚNG LY · TÍNH ĐÚNG TUỔI',
        checklist: [
          'Cân điện tử kiểm định hiển thị rõ từng ly ngay trước mặt khách hàng',
          'Tem in tách biệt rõ KL Tịnh, KL Đá, KL Vàng và Tiền công minh bạch',
          'Hóa đơn & Website đối chiếu khớp 100% dữ liệu từ phần mềm POS của tiệm'
        ],
        text: 'Tại Tiệm Vàng Kim Bảo Lâm, mọi con tem và hóa đơn đều in tách biệt khối lượng tịnh, khối lượng đá và khối lượng vàng thực tế để quý khách dễ dàng kiểm tra từng ly.'
      }
    ]
  },
  {
    slug: 'meo-chon-day-chuyen-va-mat-day',
    title: 'Mẹo chọn Dây lẻ & Dây có mặt bền khóa',
    eyebrow: 'TƯ VẤN TRANG SỨC · KIM BẢO LÂM',
    preferredCategories: ['day-chuyen', 'lac-vong', 'bong-tai'],
    summary: 'Kinh nghiệm phối trọng lượng dây chuyền với mặt dây để không bị căng đứt mắt xích, chọn kiểu dây ít rối tóc và khóa bấm chắc chắn.',
    layout: 'cards',
    scenes: [
      {
        badge: 'PHẦN 1  ·  CHỌN DÂY ĐẸP MÀ BỀN CHẮC',
        heading: 'DÂY LẺ HAY DÂY CÓ MẶT?',
        sub: 'Phối đúng tỷ lệ giúp sợi dây bền gấp nhiều lần khi đeo hằng ngày',
        chips: [['Dây lẻ', 'Tôn cổ thanh'], ['Dây + Mặt', 'Điểm nhấn'], ['Tỷ lệ', 'Dây > Mặt'], ['Khóa hộp', 'An toàn']],
        text: 'Chọn dây chuyền vàng sao cho vừa tôn dáng cổ, vừa không lo vướng tóc hay đứt gãy khi đeo cả ngày? Bí quyết nằm ở kiểu mắt xích và tỷ lệ trọng lượng với mặt dây.'
      },
      {
        badge: 'PHẦN 2  ·  QUY TẮC PHỐI DÂY & MẶT',
        heading: '3 NGUYÊN TẮC KIM HOÀN CẦN NHỚ',
        rows: [
          ['Tỷ lệ', 'Trọng lượng sợi dây nên lớn hơn mặt dây ít nhất 1,5 lần', 'Tránh mặt dây quá nặng kéo căng làm giãn mắt xích ở điểm giữa'],
          ['Mắt xích', 'Dây khoen lật, dây chữ công hoặc dây xích đặc', 'Chịu lực tốt, ít bị gập gãy khi nằm nghiêng hơn dây rỗng mảnh'],
          ['Khoen mặt', 'Khoen luồn mặt dây cần trơn nhẵn, rộng vừa đầu khóa', 'Giúp mặt dây trượt êm, không mài mòn thân dây theo thời gian']
        ],
        text: 'Khi đeo dây có mặt, bạn nên chọn sợi dây nặng hơn mặt dây tối thiểu một rưỡi lần để chịu lực tốt, ưu tiên kiểu dây khoen lật hoặc chữ công đặc giúp hạn chế gập gãy.'
      },
      {
        badge: 'PHẦN 3  ·  CHỌN ĐỘ DÀI HỢP DÁNG CỔ',
        heading: 'ĐỘ DÀI CHUẨN TÔN TỪNG TRANG PHỤC',
        compare: {
          leftTitle: 'DÂY NỮ THANH LỊCH',
          leftCodes: '42 cm – 45 cm',
          leftPoints: ['Vừa chạm xương quai xanh, cực tôn áo cổ tròn và áo dài', 'Dây lẻ bản vừa tạo ánh kim nhẹ nhàng nơi cổ', 'Dây có mặt đá sáng làm điểm nhấn sang trọng'],
          rightTitle: 'DÂY NAM & ĐEO ÁO CỔ CAO',
          rightCodes: '50 cm – 55 cm',
          rightPoints: ['Độ rủ thoải mái qua cổ áo sơ mi hoặc áo thun', 'Khóa bấm hoặc khóa hộp dày dặn, thao tác đóng mở chắc tay']
        },
        text: 'Về độ dài, cỡ 42 đến 45 xăng ti mét chạm ngang xương quai xanh rất hợp với nữ giới, trong khi cỡ 50 đến 55 xăng ti mét tạo sự thoải mái, bề thế cho nam giới.'
      },
      {
        badge: 'PHẦN 4  ·  THỬ MẪU TRỰC TIẾP TẠI TIỆM',
        heading: 'ĐA DẠNG DÂY LẺ & DÂY CÓ MẶT',
        checklist: [
          'Phân khu rõ ràng mục Dây lẻ và Dây có mặt ngay trên Website tiệm',
          'Kiểm tra độ nảy lò xo khóa dây kỹ lưỡng trước khi trao tay khách',
          'Hỗ trợ bảo hành móc khóa, làm sáng dây định kỳ tại Kim Bảo Lâm'
        ],
        text: 'Trên website và tại quầy Tiệm Vàng Kim Bảo Lâm đều chia sẵn mục Dây lẻ và Dây có mặt với trọng lượng rõ ràng, giúp bạn dễ dàng chọn đúng sợi dây ưng ý nhất.'
      }
    ]
  },
  {
    slug: 'kinh-nghiem-chon-vong-nguoi-lon-va-em-be',
    title: 'Mẹo chọn Vòng người lớn & Vòng em bé êm tay',
    eyebrow: 'CẨM NANG CHỌN VÒNG · KIM BẢO LÂM',
    preferredCategories: ['lac-vong', 'nhan', 'bong-tai'],
    summary: 'Lưu ý quan trọng khi chọn vòng tay vàng cho bé yêu và vòng kiềng người lớn để đeo êm da, khó móp méo và an toàn trong sinh hoạt.',
    layout: 'cards',
    scenes: [
      {
        badge: 'PHẦN 1  ·  MÓN QUÀ Ý NGHĨA CHO CẢ NHÀ',
        heading: 'CHỌN VÒNG SAO CHO ÊM & BỀN?',
        sub: 'Khác biệt quan trọng giữa vòng em bé và vòng người lớn',
        chips: [['Vòng bé', 'Bo tròn mịn'], ['Tăng đơ', 'Nới theo tay'], ['Vòng lớn', 'Dày dặn'], ['Khóa gài', 'Chắc chắn']],
        text: 'Mua vòng tay vàng tặng thôi nôi bé yêu hay chọn vòng đeo tay hằng ngày cho người lớn cần lưu ý điểm gì để vừa đẹp vừa không sợ cấn da, móp méo?'
      },
      {
        badge: 'PHẦN 2  ·  TIÊU CHÍ CHỌN VÒNG EM BÉ',
        heading: 'ƯU TIÊN AN TOÀN LÀN DA NON NỚT',
        rows: [
          ['Bề mặt', 'Chọn vòng trơn nhẵn, bo tròn mọi góc cạnh', 'Không chọn mẫu có chấu đá nhọn dễ vướng áo hoặc cọ vào da bé'],
          ['Thiết kế', 'Ưu tiên vòng có đoạn nới tăng đơ linh hoạt', 'Bé lớn nhanh theo từng tháng vẫn dễ dàng nới rộng không lo chật'],
          ['Chuông nhỏ', 'Hạn chế phụ kiện rời quá nhỏ nếu bé hay ngậm tay', 'Luôn kiểm tra mối hàn kín khít, chắc chắn tuyệt đối']
        ],
        text: 'Với vòng em bé, an toàn luôn đặt lên đầu: hãy chọn bề mặt trơn láng không góc cạnh, không đính chấu nhọn và ưu tiên kiểu vòng nới tăng đơ để bé đeo thoải mái khi lớn nhanh.'
      },
      {
        badge: 'PHẦN 3  ·  CHỌN VÒNG TAY NGƯỜI LỚN',
        heading: 'CHỌN ĐÚNG PHOM CỔ TAY & ĐỘ CỨNG',
        compare: {
          leftTitle: 'VÒNG BẢN ĐẶC / BẢN OVAL',
          leftCodes: 'Ôm sát dáng cổ tay',
          leftPoints: ['Phom bầu dục oval ôm theo chiều dẹt tự nhiên của cổ tay, ít xoay lật', 'Thành vòng dày hoặc vàng Tây 610 / 750 chịu va chạm bàn làm việc rất tốt', 'Có chốt gài phụ chống rơi ngay cả khi vô tình bung khóa chính'],
          rightTitle: 'CÁCH ĐO ĐỘ RỘNG CHUẨN',
          rightCodes: 'Chừa khoảng hở 1 ngón út',
          rightPoints: ['Khi cài khóa xong, luồn vừa một đầu ngón tay út vào giữa vòng và cổ tay là êm nhất']
        },
        text: 'Còn với vòng người lớn đeo đi làm hằng ngày, phom bầu dục có khóa gài kép bằng vàng 610 hoặc 750 sẽ ôm gọn cổ tay và hạn chế móp méo khi tì tay lên bàn.'
      },
      {
        badge: 'PHẦN 4  ·  TRẢI NGHIỆM TẠI KIM BẢO LÂM',
        heading: 'PHÂN MỤC RÕ · THỬ NI TẬN TÌNH',
        checklist: [
          'Website chia riêng mục Vòng em bé và Vòng người lớn rất dễ tìm mẫu',
          'Đo ni cổ tay trực tiếp, kiểm tra khóa kép an toàn trước khi giao khách',
          'Đầy đủ giấy đảm bảo & tem chuẩn TCCS 01:2026/KBL tại Kim Bảo Lâm'
        ],
        text: 'Bạn có thể xem trước danh mục Vòng em bé và Vòng người lớn trên website Tiệm Vàng Kim Bảo Lâm hoặc ghé trực tiếp cửa hàng để thử đúng ni êm tay nhất.'
      }
    ]
  },
  {
    slug: '3-thu-giu-lai-khi-mua-vang-thu-doi',
    title: '3 thứ nên giữ khi mua vàng để thu đổi nhanh',
    eyebrow: 'KINH NGHIỆM MUA BÁN VÀNG · KIM BẢO LÂM',
    preferredCategories: ['nhan', 'day-chuyen', 'lac-vong'],
    summary: 'Giải thích vì sao giữ lại Giấy đảm bảo, thông tin Tem sản phẩm và Hóa đơn giúp quá trình bán lại hoặc đổi bù mẫu mới diễn ra trong tích tắc và tối ưu quyền lợi.',
    layout: 'cards',
    scenes: [
      {
        badge: 'PHẦN 1  ·  THÓI QUEN NHỎ LỢI ÍCH LỚN',
        heading: 'MẤT GIẤY MUA VÀNG CÓ SAO KHÔNG?',
        sub: 'Giữ đủ hồ sơ món vàng giúp bạn tiết kiệm thời gian và tối ưu giá trị',
        chips: [['Giấy ĐB', 'Xác thực'], ['Tem SP', 'Đúng mã'], ['Hóa đơn', 'Rõ công'], ['QR POS', 'Tra cứu 1s']],
        text: 'Nhiều người mua trang sức xong thường cất món vàng vào hộp nhưng lại vô tình làm thất lạc tờ giấy đảm bảo. Vậy giữ đủ giấy tờ mang lại lợi ích gì khi sau này muốn đổi mẫu mới?'
      },
      {
        badge: 'PHẦN 2  ·  3 THỨ NÊN CẤT CHUNG TRONG HỘP',
        heading: 'BỘ HỒ SƠ BẢO VỆ QUYỀN LỢI CỦA BẠN',
        rows: [
          ['1. Giấy ĐB', 'Giấy Đảm Bảo Vàng chính chủ của cửa hàng', 'Xác nhận ngay nguồn gốc, tuổi vàng, trọng lượng vàng trừ đá không cần thử lại lâu'],
          ['2. Cuống tem', 'Tem thông số HLV, KL Vàng, Ký hiệu & Mã SP', 'Giúp phần mềm POS nhận diện tức thì đúng lô hàng và chế độ đổi ngang / đổi bù'],
          ['3. Ảnh chụp', 'Chụp lưu 1 tấm ảnh giấy đảm bảo trong điện thoại', 'Phòng khi giấy in bị mờ hoặc để quên ở nhà vẫn có mã QR đối chiếu ngay']
        ],
        text: 'Thứ nhất là tờ giấy đảm bảo, thứ hai là thông tin mã tem sản phẩm, và mẹo thứ ba cực kỳ tiện lợi là chụp lại một tấm ảnh giấy đảm bảo lưu trong điện thoại để không bao giờ sợ thất lạc.'
      },
      {
        badge: 'PHẦN 3  ·  ĐỔI NGANG & ĐỔI BÙ NHANH GỌN',
        heading: 'QUY TRÌNH ĐỐI CHIẾU HIỆN ĐẠI TẠI TIỆM',
        compare: {
          leftTitle: 'KHI CÓ ĐỦ GIẤY / MÃ QR',
          leftCodes: 'Quét mã 1 chạm trên POS',
          leftPoints: ['Hệ thống hiển thị ngay tuổi vàng, trọng lượng lúc mua và tiền công gốc', 'Áp dụng chính sách thu đổi ưu đãi đúng sản phẩm xuất từ tiệm', 'In phiếu đối chiếu bù trừ rõ ràng từng khoản chênh lệch'],
          rightTitle: 'NẾU LỠ THẤT LẠC GIẤY',
          rightCodes: 'Vẫn hỗ trợ tra cứu lịch sử',
          rightPoints: ['Tại Kim Bảo Lâm, lịch sử hóa đơn lưu trên hệ thống giúp tìm lại theo SĐT / tên khách']
        },
        text: 'Khi có mã hóa đơn hoặc QR trên giấy, phần mềm POS tại tiệm nạp ngay thông số gốc chỉ trong một giây để tính đổi bù chính xác. Kể cả khi lỡ quên giấy, tiệm vẫn hỗ trợ tra cứu lại theo số điện thoại.'
      },
      {
        badge: 'PHẦN 4  ·  AN TÂM GIAO DỊCH LÂU DÀI',
        heading: 'LƯU TRỮ SỐ HÓA · ĐỐI CHIẾU RÕ RÀNG',
        checklist: [
          'Mỗi giao dịch bán & đổi bù đều có hóa đơn in rõ và lưu trữ điện tử',
          'Mã QR trên phiếu bảo hành cho phép kiểm tra thông tin minh bạch',
          'Luôn đồng hành, hỗ trợ thu đổi rõ ràng tại Tiệm Vàng Kim Bảo Lâm'
        ],
        text: 'Nhờ hệ thống quản lý đồng bộ hiện đại, Tiệm Vàng Kim Bảo Lâm luôn bảo vệ trọn vẹn thông tin giao dịch để quý khách yên tâm mua sắm và nâng cấp trang sức bất cứ lúc nào.'
      }
    ]
  }
];

export const GUIDE_KNOWLEDGE_PILLARS = [
  {
    id: 'gold-science',
    eyebrow: 'KHOA HỌC & BẢN CHẤT VÀNG · KIM BẢO LÂM',
    label: 'Khoa học, vật lý & luyện kim của vàng',
    preferredCategories: ['nhan', 'day-chuyen', 'lac-vong'],
    seeds: [
      'Nguồn gốc vũ trụ của vàng: hình thành từ vụ va chạm sao neutron',
      'Vì sao vàng không bao giờ gỉ sét hay bị oxy hóa theo thời gian',
      'Độ dẻo kỳ diệu của vàng: 1 gram vàng kéo dài và dát mỏng tới mức nào',
      'Máy quang phổ XRF đo tuổi vàng chính xác mà không cần cắt thử hoạt động ra sao',
      'Vàng vàng, vàng trắng và vàng hồng 18K khác nhau ở hợp kim gì',
      'Giải mã toàn bộ ký hiệu tuổi vàng quốc tế: 999.9, 980, 750, 585, 417, 375'
    ]
  },
  {
    id: 'global-market',
    eyebrow: 'THỊ TRƯỜNG VÀNG THẾ GIỚI · KIM BẢO LÂM',
    label: 'Kinh tế, lịch sử & cơ chế thị trường vàng toàn cầu',
    preferredCategories: ['nhan', 'lac-vong', 'day-chuyen'],
    seeds: [
      'Vì sao thế giới đo vàng bằng Troy Ounce (31,1035g) còn Việt Nam dùng Chỉ và Lượng',
      'Tại sao các Ngân hàng Trung ương toàn cầu tích trữ hàng nghìn tấn vàng',
      'Quỹ ETF vàng vật chất là gì và tác động thế nào đến dòng tiền thị trường vàng',
      'Mối liên hệ giữa lãi suất Fed, đồng USD, lợi suất trái phiếu và giá vàng',
      'Lịch sử Bản vị Vàng (Gold Standard) và bước ngoặt năm 1971 của hệ thống tiền tệ',
      'Ba trung tâm giao dịch vàng lớn nhất thế giới: London LBMA, New York COMEX và Thượng Hải SGE'
    ]
  },
  {
    id: 'craft-craftsmanship',
    eyebrow: 'NGHỆ THUẬT KIM HOÀN · KIM BẢO LÂM',
    label: 'Chế tác trang sức, công nghệ kim hoàn & phân biệt đá quý',
    preferredCategories: ['day-chuyen', 'nhan', 'bong-tai'],
    seeds: [
      'Công nghệ vàng cứng 3D và vàng 5G khác gì vàng 24K truyền thống',
      'Lớp xi mạ Rhodium trên vàng trắng là gì và bao lâu nên làm mới lại',
      'So sánh dây chuyền vàng rỗng và dây chuyền đặc: ưu nhược điểm khi đeo hằng ngày',
      'Phân biệt đá CZ, Moissanite và Kim cương tự nhiên đính trên trang sức vàng',
      'Cách nhận biết dấu hiệu vàng mỹ ký mạ vàng, vàng non tuổi hoặc độn lõi',
      'Vì sao một số mối hàn trên trang sức vàng cao tuổi cần kỹ thuật hàn chuyên biệt'
    ]
  },
  {
    id: 'wearing-care',
    eyebrow: 'BÍ QUYẾT ĐEO & BẢO QUẢN · KIM BẢO LÂM',
    label: 'Kinh nghiệm chọn mẫu, phối đồ & bảo quản trang sức bền đẹp',
    preferredCategories: ['bong-tai', 'day-chuyen', 'nhan'],
    seeds: [
      'Đeo trang sức vàng khi tắm biển, bơi hồ clo hoặc xông hơi có ảnh hưởng gì không',
      'Cách chọn kiểu nhẫn và độ dày dây chuyền hài hòa với dáng tay và tông da',
      'Mẹo cất giữ nhiều món trang sức vàng chung hộp mà không làm trầy xước nhau',
      'Mẹo gỡ dây chuyền vàng mảnh bị rối thắt nút tại nhà không làm gãy mắt xích',
      'Ý nghĩa văn hóa tặng vàng trong ngày cưới, đầy tháng và ngày vía Thần Tài',
      'Dấu hiệu nhận biết chấu đá bị lỏng và cách kiểm tra định kỳ tránh rơi mất hột'
    ]
  },
  {
    id: 'smart-saving',
    eyebrow: 'TÍCH SẢN & MUA VÀNG THÔNG MINH · KIM BẢO LÂM',
    label: 'Kiến thức tài chính cá nhân, tích góp vàng & tối ưu chi phí',
    preferredCategories: ['nhan', 'lac-vong', 'day-chuyen'],
    seeds: [
      'Chiến lược mua tích góp đều đặn (DCA) 1 đến 2 chỉ vàng mỗi tháng có lợi gì',
      'Chênh lệch Mua – Bán (Spread) trong giá vàng là gì và ảnh hưởng thế nào đến người mua',
      'So sánh tích trữ vàng nhẫn tròn trơn 999.9 ép vỉ và vàng trang sức đeo hằng ngày',
      'Vai trò của vàng như tài sản phòng thủ khi lạm phát và bất ổn địa chính trị tăng',
      'Vì sao không nên bóc rách bao bì ép vỉ của vàng nhẫn và vàng miếng tích trữ',
      'Những nguyên tắc an toàn cơ bản tránh rủi ro khi mua bán và cất giữ vàng vật chất'
    ]
  },
  {
    id: 'shop-practical',
    eyebrow: 'CẨM NANG MUA BÁN VÀNG · KIM BẢO LÂM',
    label: 'Kinh nghiệm thực tế khi đi mua, đo ni, thu đổi và bảo hành vàng',
    preferredCategories: ['nhan', 'day-chuyen', 'lac-vong'],
    seeds: [
      '4 thông số bắt buộc nên kiểm tra trên tem trang sức trước khi thanh toán',
      'Cách tính trọng lượng vàng ròng trừ hột đá để luôn rõ giá trị thực của món trang sức',
      'Mẹo đo ni nhẫn và ni lắc tay chuẩn xác tại nhà theo từng thời điểm trong ngày',
      'Kinh nghiệm chọn mẫu trang sức vàng Tây đẹp bền mà vẫn dễ thu đổi nâng cấp sau này',
      'Vì sao hóa đơn, giấy đảm bảo và mã QR giúp giao dịch thu đổi diễn ra nhanh gọn hơn',
      'Những hiểu lầm phổ biến nhất của người mới lần đầu đi mua vàng tích trữ'
    ]
  }
];

export function selectGuideTopic(dayIndex) {
  const idx = ((Number(dayIndex) % GUIDE_TOPICS.length) + GUIDE_TOPICS.length) % GUIDE_TOPICS.length;
  return { index: idx, topic: GUIDE_TOPICS[idx] };
}

export function pickGuideAngle(dayIndex, recentTitles = []) {
  const all = [];
  const maxSeeds = Math.max(...GUIDE_KNOWLEDGE_PILLARS.map(p => p.seeds.length));
  // Interleave across the 6 pillars so consecutive days always cover completely different domains.
  for (let s = 0; s < maxSeeds; s++) {
    for (const pillar of GUIDE_KNOWLEDGE_PILLARS) {
      if (pillar.seeds[s]) all.push({ pillar, seed: pillar.seeds[s] });
    }
  }
  const normalizedRecent = recentTitles.map(t => String(t || '').toLowerCase());
  const start = ((Number(dayIndex) % all.length) + all.length) % all.length;
  for (let offset = 0; offset < all.length; offset++) {
    const candidate = all[(start + offset) % all.length];
    const keyWords = candidate.seed.toLowerCase().split(/\s+/).filter(w => w.length > 4).slice(0, 4);
    const repeated = keyWords.length >= 2 && normalizedRecent.some(rt => keyWords.filter(k => rt.includes(k)).length >= 3);
    if (!repeated) return candidate;
  }
  return all[start];
}

const VALID_CATS = new Set(['nhan', 'day-chuyen', 'lac-vong', 'bong-tai', 'mat-day', 'vong']);
const BANNED_GUIDE_PATTERNS = /vnexpress|tu[oổ]i\s*tr[eẻ]|cafef|vietnamnet|thanh\s*ni[eê]n|ch[aắ]c\s*ch[aắ]n\s*(t[aă]ng|l[eê]n|l[aã]i)|cam\s*k[eế]t\s*(l[aã]i|l[oợ]i\s*nhu[aậ]n)|mua\s*ngay\s*k[eẻ]o\s*l[oỡ]/i;
const cleanText = (v, max) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const slugifyGuide = s => 'ai-' + String(s || 'kien-thuc-vang')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);

export function normalizeAndValidateGuideSpec(raw, pillar) {
  if (!raw || typeof raw !== 'object') throw new Error('Kịch bản AI không phải JSON object.');
  const title = cleanText(raw.title, 72);
  const summary = cleanText(raw.summary, 260);
  if (title.length < 10 || summary.length < 50) throw new Error('Tiêu đề hoặc tóm tắt kiến thức quá ngắn.');
  if (!Array.isArray(raw.scenes) || raw.scenes.length !== 4) throw new Error('Cần đúng 4 phân cảnh cho video 9:16.');

  const s0 = raw.scenes[0] || {}, s1 = raw.scenes[1] || {}, s2 = raw.scenes[2] || {}, s3 = raw.scenes[3] || {};
  const chips = (Array.isArray(s0.chips) ? s0.chips : [])
    .map(c => Array.isArray(c) ? [cleanText(c[0], 18), cleanText(c[1], 24)] : [cleanText(c?.num, 18), cleanText(c?.sub, 24)])
    .filter(([a, b]) => a && b).slice(0, 4);
  if (chips.length < 4) throw new Error('Phân cảnh 1 cần đủ 4 chip từ khóa.');

  const rows = (Array.isArray(s1.rows) ? s1.rows : [])
    .map(r => Array.isArray(r) ? [cleanText(r[0], 18), cleanText(r[1], 62), cleanText(r[2], 110)] : [cleanText(r?.badge, 18), cleanText(r?.title, 62), cleanText(r?.desc, 110)])
    .filter(([a, b, c]) => a && b && c).slice(0, 3);
  if (rows.length < 3) throw new Error('Phân cảnh 2 cần đủ 3 dòng giải thích cốt lõi.');

  const cmp = s2.compare || {};
  const leftTitle = cleanText(cmp.leftTitle, 40), rightTitle = cleanText(cmp.rightTitle, 40);
  const leftCodes = cleanText(cmp.leftCodes, 36), rightCodes = cleanText(cmp.rightCodes, 36);
  const leftPoints = (Array.isArray(cmp.leftPoints) ? cmp.leftPoints : []).map(p => cleanText(p, 90)).filter(Boolean).slice(0, 3);
  const rightPoints = (Array.isArray(cmp.rightPoints) ? cmp.rightPoints : []).map(p => cleanText(p, 90)).filter(Boolean).slice(0, 3);
  if (!leftTitle || !rightTitle || leftPoints.length < 2 || rightPoints.length < 2) {
    throw new Error('Phân cảnh 3 cần đủ hai cột so sánh hoặc phân tích.');
  }

  const checklist = (Array.isArray(s3.checklist) ? s3.checklist : []).map(c => cleanText(c, 110)).filter(Boolean).slice(0, 3);
  if (checklist.length < 3) throw new Error('Phân cảnh 4 cần đủ 3 điểm ghi nhớ.');

  const scenes = [
    {
      badge: cleanText(s0.badge || 'PHẦN 1  ·  CÂU HỎI THÚ VỊ VỀ VÀNG', 48),
      heading: cleanText(s0.heading || title.toUpperCase(), 64),
      sub: cleanText(s0.sub || summary, 110),
      chips,
      text: cleanText(s0.text, 260)
    },
    {
      badge: cleanText(s1.badge || 'PHẦN 2  ·  BẢN CHẤT & DỮ KIỆN', 48),
      heading: cleanText(s1.heading || 'ĐIỀU ÍT NGƯỜI BIẾT', 64),
      rows,
      text: cleanText(s1.text, 280)
    },
    {
      badge: cleanText(s2.badge || 'PHẦN 3  ·  SO SÁNH & GÓC NHÌN THỰC TẾ', 48),
      heading: cleanText(s2.heading || 'PHÂN TÍCH HAI GÓC NHÌN', 64),
      compare: { leftTitle, leftCodes, leftPoints, rightTitle, rightCodes, rightPoints },
      text: cleanText(s2.text, 280)
    },
    {
      badge: cleanText(s3.badge || 'PHẦN 4  ·  3 ĐIỂM VÀNG CẦN NHỚ', 48),
      heading: cleanText(s3.heading || 'GHI NHỚ NHANH KHI MUA VÀNG', 64),
      checklist,
      text: cleanText(s3.text, 260)
    }
  ];

  const fullText = [title, summary, ...scenes.map(s => s.text)].join(' ');
  if (scenes.some(s => s.text.length < 45)) throw new Error('Lời đọc một phân cảnh quá ngắn.');
  if (BANNED_GUIDE_PATTERNS.test(fullText)) throw new Error('Nội dung chứa cụm từ cam kết lợi nhuận hoặc nguồn báo không cho phép.');

  const preferredCategories = (Array.isArray(raw.preferredCategories) ? raw.preferredCategories : pillar?.preferredCategories || ['nhan', 'day-chuyen', 'lac-vong'])
    .filter(c => VALID_CATS.has(c)).slice(0, 3);

  return {
    slug: slugifyGuide(raw.slug || title),
    title,
    eyebrow: cleanText(raw.eyebrow || pillar?.eyebrow || 'KIẾN THỨC NGÀNH VÀNG · KIM BẢO LÂM', 48),
    pillarId: pillar?.id || 'general-gold',
    generatedByAi: true,
    preferredCategories: preferredCategories.length ? preferredCategories : ['nhan', 'day-chuyen', 'lac-vong'],
    summary,
    layout: 'cards',
    scenes
  };
}

export function buildGuideCopy(story) {
  const spec = story?.guideSpec;
  if (!spec || !Array.isArray(spec.scenes) || spec.scenes.length !== 4) {
    throw new Error('Thiếu kịch bản 4 phân cảnh của cẩm nang ngành vàng.');
  }
  const script = spec.scenes.map(s => String(s.text || '').trim()).join(' ');
  const closing = spec.generatedByAi
    ? 'Kiến thức ngành vàng tham khảo từ Tiệm Vàng Kim Bảo Lâm — Vàng chuẩn tuổi · Giá minh bạch.'
    : 'Áp dụng tiêu chuẩn cơ sở TCCS 01:2026/KBL tại Tiệm Vàng Kim Bảo Lâm.';
  return {
    headline: 'Cẩm nang ngành vàng · ' + spec.title,
    summary: spec.summary + '\n\n' + closing,
    script,
    sourceUrls: ['https://tiemvangkimbaolam.id.vn']
  };
}
