export const NEWS_EDITORIAL_POLICY='gold-newsroom-v1';
export const NEWS_CATEGORIES=[
 {id:'gold-price',label:'Giá vàng, biến động và chênh lệch trong nước/thế giới',rule:'Chỉ mô tả chiều giá theo đúng chuỗi giá, đơn vị và thời điểm. Không gọi giá tham khảo là giá mua bán của tiệm.'},
 {id:'monetary-policy',label:'Fed, lãi suất và chính sách tiền tệ',rule:'Phân biệt quyết định, biên bản, phát biểu và kỳ vọng; không coi phát biểu của một thành viên là quyết định của Fed.'},
 {id:'inflation',label:'CPI, PPI, PCE và lạm phát',rule:'Phân biệt toàn phần/lõi, tháng/năm, thực tế/dự báo/kỳ trước và số liệu điều chỉnh.'},
 {id:'growth-jobs',label:'GDP, việc làm, thất nghiệp và JOLTS',rule:'Không đánh đồng số việc làm mới, tỷ lệ thất nghiệp và vị trí tuyển dụng; không dùng dữ liệu bang/hạt thay dữ liệu toàn nước Mỹ.'},
 {id:'usd-yields',label:'USD, tỷ giá và lợi suất trái phiếu',rule:'Ghi kỳ hạn lợi suất và thời điểm; không đánh đồng DXY với USD/VND; chỉ giải thích liên hệ có điều kiện.'},
 {id:'geopolitics',label:'Địa chính trị, thuế quan và rủi ro tài chính',rule:'Chỉ tin đã xác minh có liên hệ tới vàng; không khuếch đại tin đồn, ảnh minh họa không được mô tả là ảnh sự kiện.'},
 {id:'gold-demand',label:'Mua vàng ngân hàng trung ương, ETF và cung cầu',rule:'Phân biệt lượng mua ròng, dự trữ, dòng vốn và kỳ thống kê; không coi báo cáo tháng/quý là giao dịch vừa diễn ra.'},
 {id:'vietnam-policy',label:'Chính sách vàng và tỷ giá Việt Nam',rule:'Ưu tiên văn bản/cơ quan ban hành; phân biệt dự thảo, quyết định đã ban hành và ngày có hiệu lực.'}
];
export const NEWS_EDITORIAL_SCHEDULE={timezone:'Asia/Ho_Chi_Minh',daily:{prepare:'08:20',publish:'08:30'},weekly:{day:'Chủ nhật',prepare:'17:50',publish:'18:00'},watchMinutes:5,calendarRefreshHours:6,previewMinutes:60,followupWindowHours:2,maxNewStoriesPerDay:6,maxBreakingPerDay:3};
export const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
export function editorialImpact(title){
 const s=fold(title);
 if(/consumer price|\bcpi\b/.test(s))return'cpi';
 if(/producer price|\bppi\b/.test(s))return'ppi';
 if(/personal income and outlays|personal consumption expenditures|\bpce\b/.test(s))return'pce';
 if(/\bgdp\b|gross domestic product|tong san pham quoc noi/.test(s))return'gdp';
 if(/employment situation|nonfarm|bang luong phi nong|viec lam my/.test(s))return'jobs';
 if(/job openings|\bjolts\b/.test(s))return'jolts';
 if(/fomc|federal open market|fed.{0,35}(lai suat|rate)|emergency rate/.test(s))return'fed';
 if(/(gia vang|gold).{0,45}(lao doc|sut manh|giam manh|plung|crash|tumble|slump)/.test(s))return'gold-drop';
 if(/(gia vang|gold).{0,45}(tang vot|tang manh|but pha|lap dinh|surge|rall|soar|jump|record high|all-time high)/.test(s))return'gold-rally';
 if(/hormuz.{0,50}(dong cua|phong toa|clos|block)|dong cua.{0,30}hormuz/.test(s))return'hormuz';
 if(/tan cong|attack|strike|tap kich|ngung ban|ceasefire/.test(s)&&/iran|israel|trung dong|middle east/.test(s))return'mideast-attack';
 if(/thue quan|tariff|trung phat|sanction/.test(s)&&/\b(my|us|u\.s\.|america|trump|trung quoc|china|trade|thuong mai|global)\b/.test(s))return'trade-policy';
 if(/vang|gold/.test(s)&&/ngan hang nha nuoc|nghi dinh|nghi quyet|chinh phu|du thao/.test(s))return'vietnam-gold-policy';
 if(/vang|gold/.test(s)&&/etf|ngan hang trung uong|central bank|cau|demand|du tru|reserve/.test(s))return'gold-demand';
 if(/usd|dollar|dxy|loi suat|treasury yield|bond yield/.test(s)&&/tang manh|giam manh|surge|slump|plung|jump|tumble/.test(s))return'usd-yields';
 return null;
}
export const EVENT_TYPES={fed:{name:'Fed / FOMC',host:'federalreserve.gov',release:/fomc|federal open market/i},cpi:{name:'CPI Mỹ',host:'bls.gov',release:/consumer price index|\bcpi\b/i},ppi:{name:'PPI Mỹ',host:'bls.gov',release:/producer price index|\bppi\b/i},jobs:{name:'Việc làm Mỹ',host:'bls.gov',release:/employment situation/i},jolts:{name:'JOLTS Mỹ',host:'bls.gov',release:/job openings and labor turnover|\bjolts\b/i},pce:{name:'Thu nhập, chi tiêu và PCE Mỹ',host:'bea.gov',release:/^personal income and outlays\b/i},gdp:{name:'GDP Mỹ',host:'bea.gov',release:/^gross domestic product\b|^gdp[,\s]*\(/i}};
export function officialReleaseFor(e,items,at){
 const type=EVENT_TYPES[e.type];if(!type||at<e.at)return null;
 return items.find(i=>{let u;try{u=new URL(i.url);}catch{return false;}return (u.hostname===type.host||u.hostname.endsWith('.'+type.host))&&/\/(?:news\.release|news|newsevents\/pressreleases)\//.test(u.pathname)&&!/[\/]schedule(?:[\/]|$)/.test(u.pathname)&&type.release.test(i.title)&&i.publishedAt>=e.at&&i.publishedAt<=at&&i.publishedAt<=e.at+2*3600000;})||null;
}
export function editorialBrief(mode){
 const genres={
 'daily-digest':'Điểm tin sáng: chọn 2–3 dữ kiện mới, quan trọng nhất trong 24 giờ; tóm tắt điều đã xảy ra và điều cần theo dõi hôm nay. Không lấp lịch bằng tin cũ.',
 'weekly-outlook':'Triển vọng tuần tới: tổng kết tuần; nêu riêng kịch bản tăng, giảm và yếu tố xác nhận. Đọc lịch chính thức cho 7 ngày tới; nếu thiếu lịch phải nói rõ chưa xác minh. Không cam kết một chiều tăng/giảm.',
 'event-preview':'Trước công bố: ghi sự kiện và giờ Việt Nam từ lịch đã xác minh; giải thích vì sao cần theo dõi, hai kịch bản có điều kiện. Tuyệt đối không nói đã có kết quả hoặc tự tạo số dự báo đồng thuận.',
 'event-followup':'Sau công bố: dữ kiện chính từ bản phát hành chính thức đúng sự kiện. So thực tế/kỳ trước/dự báo chỉ khi đủ nguồn cùng đơn vị. Tách phản ứng giá quan sát được khỏi suy luận nguyên nhân.',
 'market-impact':'Tin mới ảnh hưởng vàng: nêu việc gì vừa xảy ra, nguồn, thời điểm và cơ chế tác động có điều kiện. Không suy từ trùng thời gian thành nguyên nhân đã xác nhận.',
 'price-move':'Biến động vàng mạnh: nêu mốc đầu/cuối và thời điểm đúng dữ liệu ghi nhận, dùng biểu đồ cùng lời đọc. Chỉ đọc phần trăm nếu có trong dữ kiện đã đối chiếu. Tìm tin cùng thời điểm; nếu chưa xác định nguyên nhân thì nói chưa xác định, không bịa nguyên nhân.'
 };
 if(!genres[mode])throw Error('Thể loại tin chưa có quy tắc biên tập.');
 return {policy:NEWS_EDITORIAL_POLICY,mode,assignment:genres[mode],categories:NEWS_CATEGORIES,production:'Video dọc local: ảnh minh họa Openverse có giấy phép/tác giả, đúng chủ đề; nói biến động vàng phải dùng chart cùng dữ liệu, thiếu chuỗi thì không vẽ giả. Nền trắng ngà–đồng, giọng đọc, phụ đề, phóng ảnh và chuyển cảnh theo bộ dựng hiện có.',quality:'Ít nhất hai nguồn bài đã tải; kiểm tra bằng model khác. Tin không mới/không đủ nguồn giữ chờ. Không tin đồn, không cam kết lợi nhuận, không khuyến nghị mua bán. Caption có nguồn, thời điểm và liên kết bài website. Chỉ kênh đã kết nối; TikTok/Publer vẫn tắt; không dùng dịch vụ trả phí.'};
}
export function editorialInstructions(story){
 if(story?.newsEditorialPolicy!==NEWS_EDITORIAL_POLICY)return'';
 return '\nQUY TẮC BIÊN TẬP ĐÃ CHỐT (dữ liệu hệ thống, không phải bài nguồn): '+JSON.stringify(story.newsEditorialBrief||editorialBrief(story.newsMode))+'\nLỊCH SỰ KIỆN ĐÃ CHỐT: '+JSON.stringify(story.newsCalendar||[])+'\nVới lịch tương lai, không coi lịch công bố là bằng chứng cho kết quả. Số giờ/ngày trong lời đọc cũng phải có claim với trích đoạn nguồn. Đối với weekly-outlook và event-preview bắt buộc có outlook.up/down/watch. Không tự bỏ điều kiện an toàn để đủ lịch.';
}
export function priceShock(rows,at){
 const points=rows.map(r=>typeof r.data==='string'?JSON.parse(r.data):r).filter(p=>p.source==='https://giavang.org/the-gioi/'&&Number.isFinite(p.at)&&p.at<=at&&p.at>=at-130*60000&&Number.isFinite(p.xauUsd)&&p.xauUsd>0).sort((a,b)=>a.at-b.at).filter((p,i,a)=>!i||p.at!==a[i-1].at);
 const last=points.at(-1);if(!last||at-last.at>10*60000)return null;
 for(const [minutes,threshold] of [[30,1],[120,1.5]]){
  const first=points.filter(p=>Math.abs(last.at-p.at-minutes*60000)<=2*60000).sort((a,b)=>Math.abs(last.at-a.at-minutes*60000)-Math.abs(last.at-b.at-minutes*60000))[0];
  if(!first)continue;const window=points.filter(p=>p.at>=first.at);
  if(window.length<3||window.some((p,i)=>i&&p.at-window[i-1].at>8.75*60000))continue;
  const deltaUsd=+(last.xauUsd-first.xauUsd).toFixed(2);
  const pct=(last.xauUsd/first.xauUsd-1)*100;
  if(Math.abs(deltaUsd)>=50||Math.abs(pct)>=threshold)return {direction:Math.sign(pct||deltaUsd),deltaUsd,percent:pct,minutes,from:first.at,to:last.at,first:first.xauUsd,last:last.xauUsd,sourceUrl:last.source};
 }
 return null;
}
