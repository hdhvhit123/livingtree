/* Living Garden 3D — cây procedural 3D lớn lên theo ngày, cảm xúc, giọng nói và ký ức.
   Mô-đun: random/genome · emotion climate · growth · voice DNA · renderer 3D · storage · UI */
{
const DAY = 86400000;
const $ = s => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Random xác định ---------- */
function hashStr(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  return h1 >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---------- 50 loài cây, mỗi loài tượng trưng một nét tính cách ----------
   arch: dec = thân chia nhiều cành lớn (tán tròn) · exc = thân chính xuyên ngọn, cành mọc vòng · tier = cành tầng nằm ngang
   trop[depth]: hướng cành (dương: vươn lên, âm: rủ xuống) · kw: từ khóa trong lời tâm sự · vp: đặc trưng giọng gợi ý */
const SPECIES = [
  {id:'oak', trait:'Người che chở', n:'Sồi', arch:'dec', h:[3.4,4.2], r:.17, tf:.36, lead:4, low:2, br:3, depth:5, ang:.8, ang2:.75, lr:.7, curl:.38, trop:[0,.05,0,-.05,-.08,-.1], horiz:.15,
   leaf:'oak', lw:.6, ls:.2, ld:7, lcol:['#4b6a2c','#58792f','#6a8a3a'], bark:'furrow', bcol:'#6a5a4c', fl:null, fruit:'acorn', fcol:'#8a6a35',
   kw:['bảo vệ','trách nhiệm','cha','bố','con cái','chăm lo','gánh vác','trụ cột','tin cậy','che chở','mạnh mẽ','vững vàng'], vp:{energy:.7, pitchHigh:.2, stability:.8},
   why:'tán tròn rộng, cành xương xẩu che chở'},
  {id:'pine', trait:'Người kiên định', n:'Thông', arch:'exc', h:[4.4,5.4], r:.13, whorls:10, perW:4, latLen:.3, br:2, depth:3, ang:1.35, ang2:.75, lr:.62, curl:.14, trop:[0,-.12,.12,.2], upturn:true,
   leaf:'needle', lw:1, ls:.24, ld:10, lcol:['#2f5a3a','#36663f','#2a4f35'], bark:'plate', bcol:'#8a5a3c', fl:null, fruit:'cone', fcol:'#7b5532',
   kw:['kiên trì','núi','mục tiêu','kỷ luật','cố gắng','công việc','thi cử','sự nghiệp','bền bỉ','vượt qua','nỗ lực','tập trung'], vp:{stability:.9, pitchVar:.2, energy:.5},
   why:'thân thẳng xuyên ngọn, tán hình tháp bền bỉ'},
  {id:'willow', trait:'Người giàu cảm xúc', n:'Liễu rủ', arch:'dec', h:[3.4,4.2], r:.13, tf:.42, lead:4, low:2, br:3, depth:4, ang:.7, ang2:.45, lr:.78, curl:.2, trop:[0,.3,-1.2,-2.4,-2.6], tipLen:1.7,
   leaf:'lance', lw:.16, ls:.17, ld:14, lcol:['#8db05a','#9fbf63','#7ca04f'], bark:'furrow', bcol:'#6a5e4c', fl:null, fruit:null,
   kw:['nhớ','buồn','mưa','hồ','sông','lặng lẽ','cô đơn','khóc','một mình','chia tay','xa cách','nước mắt'], vp:{softness:.8, energy:.25, rhythm:.2},
   why:'cành rủ dài mềm mại như đang lắng nghe'},
  {id:'cherry', trait:'Người lãng mạn', n:'Anh đào', arch:'dec', h:[3,3.8], r:.12, tf:.33, lead:4, low:1, br:3, depth:4, ang:.65, ang2:.7, lr:.72, curl:.3, trop:[0,.15,.05,0,0],
   leaf:'serrate', lw:.5, ls:.15, ld:5, lcol:['#6f9a45','#7fa851','#8bb35c'], bark:'banded', bcol:'#6b4038', fl:{c:['#ffc4d6','#fff1f5'], p:5, n:240, s:.1, k:2}, fruit:'berry', fcol:'#a8152c',
   kw:['yêu','thương','đẹp','mùa xuân','hẹn hò','lãng mạn','người ấy','hạnh phúc','ngọt ngào','dễ thương','nụ cười','rung động'], vp:{softness:.75, pitchHigh:.8, pitchVar:.5},
   why:'hoa hồng phấn phủ kín cành vào mùa nở'},
  {id:'mai', trait:'Người ấm áp, lạc quan', n:'Mai vàng', arch:'dec', h:[2.6,3.3], r:.11, tf:.3, lead:3, low:2, br:3, depth:5, ang:.75, ang2:.85, lr:.68, curl:.55, trop:[0,.1,.05,0,-.05,-.05],
   leaf:'oval', lw:.45, ls:.13, ld:3, lcol:['#8cb85a','#a3c86a','#7aa64c'], bark:'smooth', bcol:'#6e5a48', fl:{c:['#ffcf1f','#ffe066'], p:5, n:240, s:.095, k:2}, fruit:'berry', fcol:'#2b2420',
   kw:['tết','gia đình','mẹ','quê','may mắn','hy vọng','năm mới','sum họp','đoàn viên','về nhà','ấm áp','bình an'], vp:{energy:.7, rhythm:.6, softness:.5},
   why:'cành khẳng khiu, nở vàng rực như ngày đoàn viên'},
  {id:'flame', trait:'Người nhiệt huyết', n:'Phượng vĩ', arch:'dec', h:[3.2,3.9], r:.15, tf:.32, lead:5, low:0, br:3, depth:4, ang:1.05, ang2:.6, lr:.7, curl:.25, trop:[0,.05,.35,.4,.4], horiz:.55,
   leaf:'pinnate', lw:.38, ls:.36, ld:9, lcol:['#4f8a3a','#5d9842','#6aa64b'], bark:'smooth', bcol:'#7a7064', fl:{c:['#e8402a','#f36b2e'], p:5, n:260, s:.11, k:2}, fruit:'pod', fcol:'#4a3426',
   kw:['trường','học trò','tuổi trẻ','thanh xuân','mùa hè','bạn bè','kỷ niệm','tốt nghiệp','lớp học','nghỉ hè','sân trường','chia xa'], vp:{energy:.85, pitchVar:.7, rhythm:.7},
   why:'tán xòe như chiếc ô, hoa đỏ rực mùa hè'},
  {id:'birch', trait:'Người yêu tự do', n:'Bạch dương', arch:'exc', h:[4.2,5], r:.09, whorls:8, perW:3, latLen:.3, br:3, depth:4, ang:.75, ang2:.6, lr:.7, curl:.25, trop:[0,.12,-.35,-.6,-.7],
   leaf:'serrate', lw:.7, ls:.12, ld:7, lcol:['#8fb04a','#a1bd55','#b3c75f'], bark:'birch', bcol:'#ece9e2', fl:null, fruit:'catkin', fcol:'#7b6a45',
   kw:['tự do','gió','đi xa','du lịch','bay','khám phá','phiêu lưu','con đường','bầu trời','nhẹ nhõm','thay đổi','mới mẻ'], vp:{pitchHigh:.7, rhythm:.6, softness:.6},
   why:'thân trắng thanh mảnh, cành non buông nhẹ theo gió'},
  {id:'maple', trait:'Người sáng tạo', n:'Phong', arch:'dec', h:[3.4,4.1], r:.14, tf:.38, lead:4, low:2, br:3, depth:4, ang:.75, ang2:.7, lr:.72, curl:.28, trop:[0,.15,.08,0,0],
   leaf:'maple', lw:1, ls:.2, ld:6, lcol:['#c2452d','#d8682f','#e39b3a'], bark:'furrow', bcol:'#655650', fl:null, fruit:'samara', fcol:'#b06a3a',
   kw:['vẽ','âm nhạc','hát','đam mê','sáng tạo','nghệ thuật','mùa thu','màu sắc','viết','thiết kế','ý tưởng','cảm hứng'], vp:{pitchVar:.85, energy:.6},
   why:'lá chân vịt đổi màu rực rỡ như một bức tranh'},
  {id:'ginkgo', trait:'Người trầm tư', n:'Bạch quả', arch:'exc', h:[4,4.8], r:.12, whorls:6, perW:3, latLen:.36, br:2, depth:3, ang:.85, ang2:.6, lr:.65, curl:.3, trop:[0,.2,.1,0],
   leaf:'fan', lw:1, ls:.14, ld:11, lcol:['#e3c440','#edd35a','#c9b13a'], bark:'furrow', bcol:'#776a5e', fl:null, fruit:'berry', fcol:'#d9b76a',
   kw:['sách','đọc','suy nghĩ','kiên nhẫn','thời gian','triết lý','ý nghĩa','trầm tư','học hỏi','chiêm nghiệm','hiểu biết','lâu dài'], vp:{rhythm:.25, stability:.8, energy:.35},
   why:'lá rẻ quạt vàng óng, loài cây sống qua hàng nghìn năm'},
  {id:'crape', trait:'Người mơ mộng', n:'Bằng lăng', arch:'dec', h:[3,3.7], r:.11, tf:.32, lead:4, low:1, br:3, depth:4, ang:.55, ang2:.6, lr:.72, curl:.3, trop:[0,.25,.15,.05,0],
   leaf:'oval', lw:.5, ls:.15, ld:5, lcol:['#5f8f42','#6e9c4b','#7ea956'], bark:'mottled', bcol:'#a8907c', fl:{c:['#a57fd6','#c7a6ee'], p:6, n:220, s:.085, k:3}, fruit:'berry', fcol:'#6a5040',
   kw:['thơ','mơ','mộng','dịu dàng','màu tím','nhẹ nhàng','lãng đãng','buổi chiều','hoài niệm','mong chờ','ước','vu vơ'], vp:{softness:.85, energy:.35, pitchVar:.55},
   why:'chùm hoa tím mộng mơ trên tán hình bình'},
  {id:'bang', trait:'Người giản dị, gần gũi', n:'Bàng', arch:'tier', h:[3.6,4.4], r:.14, whorls:4, perW:5, latLen:.48, br:3, depth:3, ang:1.45, ang2:.7, lr:.6, curl:.15, trop:[0,0,.25,.3], upturn:true,
   leaf:'obovate', lw:.55, ls:.3, ld:4, lcol:['#4f8a3a','#5f9a42','#46803a'], bark:'furrow', bcol:'#685c54', fl:null, fruit:'berry', fcol:'#6e8b3d',
   kw:['phố','hàng xóm','cà phê','bình yên','thường ngày','đi làm','góc nhỏ','quán','ban công','chợ','con hẻm','buổi sáng'], vp:{energy:.5, rhythm:.5, softness:.5},
   why:'cành xếp tầng ngang như mái hiên phố cũ'},
  {id:'banyan', trait:'Người trọng cội nguồn', n:'Cây si', arch:'dec', h:[3.2,3.8], r:.24, tf:.34, lead:5, low:1, br:3, depth:4, ang:.95, ang2:.7, lr:.68, curl:.35, trop:[0,.15,.12,.05,0], horiz:.35, aerial:true,
   leaf:'oval', lw:.5, ls:.12, ld:7, lcol:['#2f5e2a','#3a6b31','#467a38'], bark:'mottled', bcol:'#8a8174', fl:null, fruit:'berry', fcol:'#a8402a',
   kw:['ông','bà','tổ tiên','làng','cội nguồn','truyền thống','chùa','đình','nguồn cội','ký ức xưa','ngày xưa','tuổi thơ'], vp:{pitchHigh:.15, rhythm:.3, stability:.7},
   why:'gốc to, rễ phụ buông xuống như sợi dây nối với cội nguồn'},
  // Loài thứ 13: cây cổ thụ màu nước của thư viện 00GameDevs (Watercolor Tree 2). Dáng do thư viện vẽ, độ lớn, mật độ lá, màu và gió do lời kể và cảm xúc.
  {id:'ancient', trait:'Người an nhiên', n:'Cổ thụ màu nước', lib:'watercolor', arch:'dec', h:[3.6,4.4], r:.2, tf:.35, lead:4, low:1, br:3, depth:4, ang:.9, ang2:.7, lr:.7, curl:.3, trop:[0,.1,.05,0],
   leaf:'oval', lw:.5, ls:.15, ld:6, lcol:['#4e9657','#84c960','#264a44'], bark:'mottled', bcol:'#4a5545', fl:null, fruit:null,
   kw:['an yên','an nhiên','thiền','tĩnh lặng','chữa lành','biết ơn','hít thở','chậm lại','thiên nhiên','khu rừng','buông bỏ','tĩnh tâm'], vp:{softness:.75, stability:.85, energy:.3, rhythm:.3},
   why:'cổ thụ tán xòe rộng, lá và ánh sáng loang như một bức tranh màu nước'},
];

// 37 loài thêm sau: dựng từ kiến trúc của một loài gốc, đổi dáng, lá, vỏ, hoa, quả và ý nghĩa tính cách
const EXTRA_SPECIES = [
 ['pine', {id:'cypress', n:'Bách', trait:'Người chính trực', h:[4.6,5.6], r:.1, whorls:14, perW:4, latLen:.12, ang:.45, ang2:.5, curl:.1, trop:[0,.4,.3,.3], lcol:['#29452f','#2f5236','#244029'], bcol:'#6b4f3c',
   kw:['ngay thẳng','chính trực','trung thực','nguyên tắc','công bằng','thẳng thắn','lẽ phải','giữ lời','danh dự','đúng sai'], vp:{stability:.9, energy:.55, pitchVar:.2}, why:'thân thẳng tắp, tán thuôn như ngọn nến hướng lên trời'}],
 ['pine', {id:'spruce', n:'Vân sam', trait:'Người cẩn trọng', h:[4.2,5.2], whorls:12, perW:5, latLen:.34, ang:1.45, ang2:.9, trop:[0,-.25,-.1,0], upturn:false, lcol:['#2c4f45','#335a4e','#3d6656'], bcol:'#6b5544',
   kw:['cẩn thận','kỹ lưỡng','chu toàn','kế hoạch','sắp xếp','ngăn nắp','chuẩn bị','tỉ mỉ','chi tiết','lo xa'], vp:{stability:.85, rhythm:.3, energy:.4}, why:'tán hình chóp đều đặn, từng tầng cành xếp ngay ngắn'}],
 ['bang', {id:'araucaria', n:'Bách tán', trait:'Người kỷ luật', h:[4.4,5.4], r:.1, whorls:7, perW:5, latLen:.36, ang:1.5, ang2:.9, curl:.08, trop:[0,0,.2,.25], leaf:'needle', lw:1, ls:.16, ld:12, lcol:['#2f5a3a','#3a6a44','#2a5034'], bark:'plate', bcol:'#7a5a44', fruit:'cone', fcol:'#7b5532',
   kw:['kỷ luật','đúng giờ','nề nếp','thói quen','lịch trình','quy củ','rèn luyện','tự giác','đều đặn','trật tự'], vp:{stability:.95, rhythm:.45, pitchVar:.15}, why:'cành mọc thành từng tầng đều như những bậc thang'}],
 ['pine', {id:'juniper', n:'Bách xù', trait:'Người cá tính', h:[2.6,3.4], r:.14, whorls:8, perW:4, latLen:.3, ang:1.1, curl:.7, trop:[0,.15,.1,.05], lcol:['#3e5a4a','#4a6956','#566f5b'], bark:'furrow', bcol:'#7a6352', fruit:'berry', fcol:'#4a5f8a',
   kw:['cá tính','khác người','độc lập','tự quyết','phong cách','bướng','riêng mình','số đông','gai góc','theo ý mình'], vp:{pitchVar:.75, energy:.6, stability:.4}, why:'thân vặn xoắn, mỗi cây một dáng chẳng giống ai'}],
 ['pine', {id:'redwood', n:'Cù tùng', trait:'Người hoài bão lớn', h:[5.4,6.4], r:.2, whorls:12, latLen:.22, ang:1.3, trop:[0,-.1,.1,.15], lcol:['#2e5236','#365c3c','#3f6844'], bcol:'#9a4f32',
   kw:['ước mơ lớn','hoài bão','khát vọng','vươn xa','thành tựu','đỉnh cao','tương lai','tham vọng','lớn lao','làm nên chuyện'], vp:{energy:.8, stability:.75, pitchHigh:.3}, why:'thân đỏ sẫm vươn cao vượt mọi tán rừng'}],
 ['birch', {id:'casuarina', n:'Phi lao', trait:'Người vững vàng trước sóng gió', h:[4.4,5.4], r:.1, leaf:'needle', lw:.6, ls:.22, ld:12, lcol:['#5f7f55','#6b8a5e','#557448'], bark:'furrow', bcol:'#5e5248', trop:[0,.15,-.2,-.4,-.5], fruit:'cone', fcol:'#6a5238', sway:1.4,
   kw:['sóng gió','chịu đựng','không bỏ cuộc','biển','gió bão','vững lòng','vượt khó','kiên gan','trụ vững','giông bão'], vp:{stability:.8, energy:.6, softness:.4}, why:'lá kim mảnh rì rào, đứng vững trước gió biển'}],
 ['birch', {id:'eucalyptus', n:'Bạch đàn', trait:'Người thích nghi nhanh', h:[4.6,5.6], r:.1, leaf:'oval', lw:.3, ls:.2, ld:6, lcol:['#7d9c8a','#8aa996','#6f8f7d'], bark:'mottled', bcol:'#cfc6b4', trop:[0,.2,-.1,-.3,-.4], sway:1.3,
   kw:['thích nghi','linh hoạt','môi trường mới','chuyển nhà','học nhanh','xoay xở','đổi việc','làm quen','ứng biến','nhanh nhạy'], vp:{rhythm:.75, energy:.6, pitchVar:.5}, why:'lớn nhanh, thân nhẵn bong vỏ, lá xanh bạc hướng nắng'}],
 ['ginkgo', {id:'poplar', n:'Dương', trait:'Người cầu tiến', h:[4.8,5.8], r:.1, whorls:9, perW:3, latLen:.18, ang:.45, ang2:.4, trop:[0,.5,.4,.3], leaf:'serrate', lw:.8, ls:.13, ld:8, lcol:['#7fa84a','#8db455','#9bbf5f'], bcol:'#8a8270', fruit:'catkin', fcol:'#8a7a50', sway:1.3,
   kw:['cầu tiến','phát triển bản thân','tiến bộ','học thêm','tốt hơn','phấn đấu','mục tiêu mới','thăng tiến','vươn lên','cải thiện'], vp:{energy:.7, pitchHigh:.6, rhythm:.6}, why:'dáng cột thon, mọi cành đều vươn thẳng lên'}],
 ['oak', {id:'beech', n:'Dẻ gai', trait:'Người điềm tĩnh', h:[3.6,4.4], r:.16, curl:.25, leaf:'oval', lw:.55, ls:.16, ld:7, lcol:['#5f8a3a','#6c9644','#79a24c'], bark:'smooth', bcol:'#9a9890', fruit:'berry', fcol:'#7a5a35',
   kw:['điềm tĩnh','bình tĩnh','từ tốn','không vội','nhẫn nại','chậm rãi','thong dong','ôn hòa','giữ bình tĩnh','bình thản'], vp:{stability:.85, rhythm:.25, energy:.4}, why:'vỏ xám nhẵn như đá, tán rộng tỏa bóng mát yên tĩnh'}],
 ['crape', {id:'elm', n:'Du', trait:'Người đáng tin cậy', h:[3.8,4.6], r:.15, leaf:'serrate', lw:.6, ls:.16, ld:7, lcol:['#4f7d35','#5b8a3e','#679647'], bark:'furrow', bcol:'#6a5d52', fruit:'samara', fcol:'#a7a35a', scMod:{vase:1.8, rx:.55},
   kw:['giữ chữ tín','đáng tin','lời hứa','đúng hẹn','nhờ cậy','chỗ dựa','tận tâm','có trách nhiệm','đáng tin cậy','giữ lời hứa'], vp:{stability:.85, energy:.55, pitchHigh:.3}, why:'tán hình bình rộng, che mát cả con đường'}],
 ['oak', {id:'walnut', n:'Óc chó', trait:'Người lý trí', h:[3.4,4.2], curl:.3, leaf:'pinnate', lw:.4, ls:.3, ld:7, lcol:['#557d38','#628a40','#6e9648'], bcol:'#5a4c42', fruit:'berry', fcol:'#5e6b35',
   kw:['logic','lý trí','phân tích','tính toán','lập luận','khoa học','giải quyết vấn đề','dữ liệu','hợp lý','tư duy'], vp:{stability:.75, softness:.3, pitchVar:.3}, why:'tán rộng, quả vỏ cứng giữ nhân bên trong'}],
 ['oak', {id:'lim', n:'Lim', trait:'Người cứng cỏi', h:[3.8,4.6], r:.19, leaf:'pinnate', lw:.4, ls:.26, ld:8, lcol:['#2f5a2c','#386632','#42713a'], bark:'plate', bcol:'#5a4a3e', fruit:'pod', fcol:'#4a3a2a',
   kw:['cứng cỏi','gan lì','không khuất phục','chịu khổ','tự lập','tự đứng lên','không than','rắn rỏi','lì lợm','sắt đá'], vp:{energy:.75, stability:.85, softness:.2}, why:'gỗ rắn như sắt, tán sẫm đứng vững trăm năm'}],
 ['banyan', {id:'xacu', n:'Xà cừ', trait:'Người độ lượng', h:[4,4.8], r:.22, aerial:false, leaf:'pinnate', lw:.45, ls:.26, ld:7, lcol:['#3d6e30','#477a37','#53863f'], bark:'mottled', bcol:'#8a6f5a', fruit:'berry', fcol:'#7a5a3a',
   kw:['độ lượng','tha thứ','rộng lượng','bỏ qua','không chấp','bao dung','thông cảm','nhường nhịn','khoan dung','cảm thông'], vp:{softness:.6, stability:.75, pitchHigh:.2}, why:'tán khổng lồ xòe rộng, thân loang lổ che bóng cả góc phố'}],
 ['banyan', {id:'bodhi', n:'Bồ đề', trait:'Người giàu lòng trắc ẩn', h:[3.8,4.4], aerial:false, leaf:'oval', lw:.7, ls:.17, ld:6, lcol:['#4a8a3a','#56963f','#62a248'], bark:'smooth', bcol:'#8f8679', fruit:'berry', fcol:'#6a3a5a',
   kw:['thương người','trắc ẩn','từ bi','giúp đỡ','sẻ chia','tử tế','lòng tốt','thiện nguyện','vị tha','làm việc thiện'], vp:{softness:.8, energy:.35, stability:.7}, why:'lá hình tim đuôi nhọn rung nhẹ, tán rộng hiền hòa'}],
 ['oak', {id:'agarwood', n:'Trầm hương', trait:'Người mạnh lên sau tổn thương', h:[3,3.6], r:.12, curl:.45, leaf:'oval', lw:.45, ls:.14, ld:6, lcol:['#4a7a3e','#558648','#609250'], bark:'smooth', bcol:'#8a7e6c', fruit:'berry', fcol:'#6e7a3a',
   kw:['tổn thương','vết thương','vượt qua nỗi đau','đứng dậy','trưởng thành','mạnh mẽ hơn','vấp ngã','chữa lành vết thương','sau tất cả','bài học'], vp:{softness:.55, stability:.6, energy:.45}, why:'gỗ chỉ kết hương ở nơi từng bị tổn thương'}],
 ['mai', {id:'olive', n:'Ô liu', trait:'Người hòa giải', h:[2.8,3.4], r:.16, curl:.7, leaf:'oval', lw:.25, ls:.12, ld:7, lcol:['#8a9a78','#9aa886','#7a8c6a'], bark:'furrow', bcol:'#7a6e5c', fl:null, fruit:'berry', fcol:'#3a4a2a',
   kw:['hòa giải','hòa bình','dàn xếp','hai phía','không tranh cãi','hòa thuận','gắn kết','trung gian','hàn gắn','êm ấm'], vp:{softness:.7, stability:.7, pitchVar:.35}, why:'thân vặn xoắn già cỗi, lá bạc xanh, biểu tượng của hòa bình'}],
 ['cherry', {id:'apple', n:'Táo', trait:'Người hào phóng', h:[2.8,3.4], leaf:'oval', lw:.55, ls:.15, ld:6, lcol:['#5f8f3d','#6c9a46','#79a650'], bark:'furrow', bcol:'#6a5848', fl:{c:['#fff4f6','#f7c9d4'], p:5, n:200, s:.1, k:2}, fruit:'berry', fcol:'#c8352a',
   kw:['hào phóng','chia sẻ','cho đi','tặng quà','khao','đãi','rộng rãi','hết lòng','chăm sóc người khác','san sẻ'], vp:{energy:.6, softness:.6, pitchHigh:.5}, why:'hoa trắng hồng mùa xuân, quả đỏ trĩu cành để chia cho mọi người'}],
 ['mai', {id:'orange', n:'Cam', trait:'Người tràn đầy năng lượng', h:[2.6,3.2], leaf:'oval', lw:.5, ls:.14, ld:7, lcol:['#2f6a2c','#3a7633','#46823b'], bark:'smooth', bcol:'#6a6050', fl:{c:['#ffffff','#fff6dc'], p:5, n:160, s:.075, k:2}, fruit:'berry', fcol:'#f08a1c',
   kw:['năng lượng','năng động','sức sống','thể thao','chạy bộ','hoạt bát','sôi nổi','nhiệt tình','khỏe khoắn','tập gym'], vp:{energy:.9, rhythm:.8, pitchHigh:.6}, why:'tán xanh bóng, quả cam rực như những đốm nắng'}],
 ['mai', {id:'pomelo', n:'Bưởi', trait:'Người đằm thắm', h:[2.8,3.4], leaf:'oval', lw:.6, ls:.17, ld:6, lcol:['#3a6e30','#447a37','#50863f'], bark:'smooth', bcol:'#6a6050', fl:{c:['#ffffff','#f6f1de'], p:5, n:180, s:.09, k:2}, fruit:'berry', fcol:'#c8d64a',
   kw:['đằm thắm','nết na','hiền dịu','tình cảm','dịu êm','thương nhà','e ấp','nhỏ nhẹ','ân cần','nữ tính'], vp:{softness:.8, energy:.35, pitchVar:.4}, why:'hoa bưởi trắng thơm dịu, đậm đà mà kín đáo'}],
 ['mai', {id:'starfruit', n:'Khế', trait:'Người hiền hậu, biết đủ', h:[2.6,3.2], leaf:'pinnate', lw:.35, ls:.24, ld:7, lcol:['#4f8a3a','#5b9642','#67a24b'], bark:'smooth', bcol:'#6a5c4c', fl:{c:['#d9789a','#b85c86'], p:5, n:220, s:.05, k:3}, fruit:'berry', fcol:'#e8c43a',
   kw:['biết đủ','hiền hậu','giản đơn','không tham','an phận','đủ đầy','trân quý','vừa đủ','mộc mạc','chân chất'], vp:{softness:.7, energy:.35, rhythm:.35}, why:'cây khế cổ tích, hoa tím li ti, quả vàng năm cánh'}],
 ['oak', {id:'jackfruit', n:'Mít', trait:'Người thật thà', h:[3.4,4], r:.16, leaf:'obovate', lw:.5, ls:.2, ld:6, lcol:['#2f5e2a','#386a31','#427638'], bark:'smooth', bcol:'#7a6a58', fruit:'berry', fcol:'#9aa83a',
   kw:['thật thà','chân thật','nói thẳng','không giả tạo','vụng về','thô mộc','bộc trực','ngay thật','thật lòng','nói thật'], vp:{energy:.55, softness:.45, pitchVar:.3}, why:'vỏ quả xù xì nhưng bên trong ngọt thơm'}],
 ['flame', {id:'tamarind', n:'Me', trait:'Người hóm hỉnh', h:[3.2,3.8], horiz:.3, leaf:'pinnate', lw:.28, ls:.26, ld:10, lcol:['#5a8f3a','#66a043','#72ab4c'], bark:'furrow', bcol:'#5e5248', fl:{c:['#f2d35a','#e08a5a'], p:5, n:140, s:.05, k:3}, fruit:'pod', fcol:'#8a6a45',
   kw:['hài hước','vui tính','đùa','chọc cười','tinh nghịch','lém lỉnh','hóm hỉnh','trêu','pha trò','lầy'], vp:{pitchVar:.8, rhythm:.75, energy:.65}, why:'lá me li ti rung rinh, quả chua chua tinh nghịch'}],
 ['cherry', {id:'peach', n:'Đào', trait:'Người duyên dáng, hiếu khách', h:[2.6,3.2], curl:.45, leaf:'serrate', lw:.3, ls:.16, lcol:['#6a9a45','#77a650','#84b25a'], bcol:'#5a3a32', fl:{c:['#ff8fb4','#ffb6cf'], p:5, n:260, s:.1, k:2}, fruit:'berry', fcol:'#f2a07a',
   kw:['hiếu khách','duyên dáng','đón tiếp','khách khứa','tiệc','mời bạn','vui vầy','đông vui','bạn mới','niềm nở'], vp:{pitchHigh:.7, energy:.65, softness:.6}, why:'hoa đào hồng thắm báo xuân, đón khách đến nhà'}],
 ['mai', {id:'plum', n:'Mơ trắng', trait:'Người thanh cao', h:[2.4,3], curl:.8, lcol:['#6a9a4a','#78a655','#86b260'], bark:'furrow', bcol:'#3e3630', fl:{c:['#ffffff','#f2f6f0'], p:5, n:220, s:.085, k:2}, fruit:'berry', fcol:'#d8c24a',
   kw:['thanh cao','giữ mình','khí chất','thanh lịch','tao nhã','tự trọng','chạy theo','sang trọng','cốt cách','trong sạch'], vp:{softness:.65, stability:.75, pitchHigh:.55}, why:'cành khô gân guốc vẫn nở trắng giữa giá rét'}],
 ['cherry', {id:'magnolia', n:'Mộc lan', trait:'Người tự tin', h:[3.2,3.8], leaf:'obovate', lw:.5, ls:.2, ld:5, lcol:['#3f6e36','#4a7a3e','#558648'], bark:'smooth', bcol:'#8a8278', fl:{c:['#ffffff','#f6d6e6'], p:6, n:120, s:.17, k:1}, fruit:'catkin', fcol:'#b04a4a',
   kw:['tự tin','tự tôn','dám nói','tỏa sáng','đám đông','phát biểu','thuyết trình','chủ động','dẫn đầu','quyết đoán'], vp:{energy:.75, stability:.8, pitchVar:.45}, why:'những bông hoa lớn nở kiêu hãnh trên cành'}],
 ['crape', {id:'bauhinia', n:'Hoa ban', trait:'Người chân thành', h:[2.8,3.4], leaf:'obovate', lw:.7, ls:.15, lcol:['#5f8f42','#6c9c4b','#79a856'], bark:'smooth', bcol:'#7a7064', fl:{c:['#ffffff','#f4c6dc'], p:5, n:200, s:.11, k:2}, fruit:'pod', fcol:'#5a4a35',
   kw:['chân thành','tình bạn','thật tâm','giữ tình','gắn bó','tri kỷ','tấm lòng','trọn vẹn','bạn thân','tin nhau'], vp:{softness:.7, energy:.5, stability:.65}, why:'hoa ban trắng tinh khôi của núi rừng Tây Bắc'}],
 ['bang', {id:'bombax', n:'Gạo', trait:'Người bản lĩnh', h:[4.2,5], r:.17, whorls:5, perW:4, latLen:.42, ang:1.35, trop:[0,0,.3,.35], leaf:'obovate', lw:.5, ls:.18, ld:2, lcol:['#5a8a3a','#66963f','#729e48'], bark:'plate', bcol:'#8a7a6c', fl:{c:['#d8261c','#ee4a2a'], p:5, n:160, s:.16, k:1}, fruit:'pod', fcol:'#5a4a35',
   kw:['bản lĩnh','dám làm','dám chịu','quyết liệt','không sợ','thử thách','đối mặt','can đảm','dũng cảm','liều'], vp:{energy:.85, stability:.7, pitchHigh:.3}, why:'hoa gạo đỏ rực trên cành trơ lá, đứng một mình giữa cánh đồng'}],
 ['bang', {id:'milkwood', n:'Hoa sữa', trait:'Người kín đáo, sâu sắc', h:[4.2,5], whorls:6, perW:6, latLen:.34, leaf:'obovate', lw:.45, ls:.2, ld:6, lcol:['#2f5e2a','#3a6a31','#467638'], bark:'smooth', bcol:'#8a8278', fl:{c:['#f4f2dc','#e9e6c4'], p:5, n:220, s:.05, k:3}, fruit:'pod', fcol:'#5a4a35',
   kw:['kín đáo','sâu sắc','ít nói','hướng nội','quan sát','giữ trong lòng','thầm lặng','tinh ý','nội tâm','lặng thầm'], vp:{softness:.65, energy:.3, rhythm:.3}, why:'tán xếp tầng xanh thẫm, hương hoa nồng nàn mỗi độ thu về'}],
 ['cherry', {id:'sua', n:'Hoa sưa', trait:'Người trong sáng', h:[3.2,3.8], leaf:'pinnate', lw:.35, ls:.2, ld:5, lcol:['#6a9a45','#76a64f','#82b259'], bark:'furrow', bcol:'#6a5e52', fl:{c:['#ffffff','#f7f9f2'], p:5, n:280, s:.06, k:3}, fruit:'pod', fcol:'#8a7a50',
   kw:['trong sáng','ngây thơ','tinh khôi','thuần khiết','đơn thuần','trong trẻo','tin người','thật tình','vô tư','trong veo'], vp:{softness:.75, pitchHigh:.7, energy:.45}, why:'hoa sưa trắng muốt phủ kín cành như mây'}],
 ['crape', {id:'cassia', n:'Muồng hoàng yến', trait:'Người rạng rỡ', h:[3.2,3.8], leaf:'pinnate', lw:.4, ls:.26, lcol:['#5f8f3a','#6b9b43','#77a74c'], bark:'smooth', bcol:'#7a7064', fl:{c:['#ffd21f','#ffe45a'], p:5, n:280, s:.085, k:3}, fruit:'pod', fcol:'#3a2a1e',
   kw:['rạng rỡ','tươi cười','lạc quan','tích cực','tươi sáng','luôn cười','truyền năng lượng','ánh nắng','nhìn mặt tốt','vượt lên'], vp:{energy:.75, pitchHigh:.65, rhythm:.6}, why:'những chùm hoa vàng rực buông như chuỗi nắng'}],
 ['cherry', {id:'tabebuia', n:'Kèn hồng', trait:'Người hồn nhiên, vui tươi', h:[3.2,3.8], leaf:'oval', lw:.4, ls:.17, lcol:['#5a8a3a','#66963f','#72a248'], bark:'furrow', bcol:'#7a6e64', fl:{c:['#f28ab8','#f6b0d0'], p:5, n:260, s:.1, k:2}, fruit:'pod', fcol:'#6a5a40',
   kw:['vui tươi','nhí nhảnh','trẻ trung','ríu rít','nhảy múa','ca hát','hồn nhiên','vô tư lự','tươi tắn','tung tăng'], vp:{pitchHigh:.85, rhythm:.75, energy:.75}, why:'hoa kèn hồng rộn rã phủ kín phố mùa khô'}],
 ['flame', {id:'jacaranda', n:'Phượng tím', trait:'Người tinh tế', h:[3.2,3.8], leaf:'pinnate', lw:.3, ls:.3, ld:9, lcol:['#5a8f45','#66a04f','#72ab58'], bark:'furrow', bcol:'#6e6258', fl:{c:['#8a7ad8','#a99aeb'], p:5, n:280, s:.09, k:2}, fruit:'pod', fcol:'#5a4a35',
   kw:['tinh tế','thẩm mỹ','gu','chỉn chu','cảm nhận','tiểu tiết','cái đẹp','thời trang','trang trí','sắc sảo'], vp:{softness:.7, pitchVar:.6, energy:.45}, why:'tán lá mịn như lông vũ, hoa tím xanh nhẹ như sương'}],
 ['mai', {id:'camellia', n:'Sơn trà', trait:'Người khiêm nhường', h:[2.4,3], leaf:'oval', lw:.55, ls:.14, lcol:['#24502a','#2c5c30','#356836'], bark:'smooth', bcol:'#7a6e62', fl:{c:['#d83a4a','#f07080'], p:6, n:140, s:.1, k:1}, fruit:'berry', fcol:'#7a5a3a',
   kw:['khiêm tốn','khiêm nhường','nhún nhường','cống hiến','không khoe','đứng sau','giúp người','giản dị','phô trương','nhường người'], vp:{softness:.7, energy:.35, stability:.7}, why:'lá xanh thẫm bóng, hoa đỏ nở lặng lẽ giữa mùa đông'}],
 ['oak', {id:'frangipani', n:'Hoa đại', trait:'Người tận tụy', h:[2.8,3.4], r:.15, lead:3, br:2, depth:4, curl:.3, trop:[0,.3,.25,.2,.1], leaf:'obovate', lw:.4, ls:.3, ld:3, lcol:['#3f7a36','#4a863e','#559248'], bark:'smooth', bcol:'#8a8a7c', fl:{c:['#ffffff','#fbe27a'], p:5, n:140, s:.12, k:2}, fruit:null, noSC:true,
   kw:['tận tụy','chăm chỉ','siêng năng','cần cù','không ngại khó','miệt mài','chịu khó','tần tảo','chuyên cần','làm việc'], vp:{stability:.75, energy:.55, rhythm:.5}, why:'cành mập phân đôi, hoa trắng nhụy vàng thơm dịu quanh năm'}],
 ['willow', {id:'locvung', n:'Lộc vừng', trait:'Người chung thủy', h:[2.8,3.4], r:.16, trop:[0,.2,-.3,-.6,-.7], tipLen:1, leaf:'obovate', lw:.45, ls:.2, ld:6, lcol:['#3f7a36','#4a863e','#559248'], bark:'furrow', bcol:'#6a5e4c', fl:{c:['#d42a3a','#e8506a'], p:4, n:200, s:.06, k:3}, fruit:null, sway:1.2,
   kw:['chung thủy','một lòng','trước sau như một','lâu dài','không đổi thay','son sắt','giữ gìn','người thương','mãi bên nhau','thủy chung'], vp:{softness:.75, stability:.8, energy:.35}, why:'cành rủ bên hồ, chuỗi hoa đỏ buông xuống mặt nước'}],
 ['oak', {id:'baobab', n:'Bao báp', trait:'Người khác biệt', h:[2.8,3.4], r:.38, tf:.62, lead:4, low:0, br:3, depth:3, ang:1, curl:.35, trop:[0,.25,.1,0], leaf:'oval', lw:.5, ls:.14, ld:4, lcol:['#5a8a3a','#66963f','#729e48'], bark:'smooth', bcol:'#9a8a78', fl:{c:['#ffffff','#f6efe0'], p:5, n:40, s:.14, k:1}, fruit:'berry', fcol:'#8a8a6a', noSC:true,
   kw:['khác biệt','độc đáo','không giống ai','kỳ lạ','phá cách','sáng kiến','nghĩ khác','đặc biệt','lập dị','độc nhất'], vp:{pitchVar:.7, energy:.55, softness:.4}, why:'thân phình to như chiếc bình, tán nhỏ trên cao, không giống bất kỳ cây nào'}],
 ['oak', {id:'sophora', n:'Hòe', trait:'Người hiếu học', h:[3.4,4], leaf:'pinnate', lw:.35, ls:.22, ld:8, lcol:['#3f7a36','#4a863e','#559248'], bcol:'#5e544a', fl:{c:['#f4eeb0','#e8df8a'], p:5, n:220, s:.05, k:3}, fruit:'pod', fcol:'#7a8a3a',
   kw:['hiếu học','ham học','thi đỗ','học bổng','điểm cao','nghiên cứu','kiến thức','tò mò','ham hiểu biết','đi học'], vp:{stability:.7, rhythm:.45, pitchHigh:.5}, why:'cây hòe sân đình, hoa vàng nhạt gắn với đèn sách thi cử'}],
];
for (const [base, o] of EXTRA_SPECIES) {
  const b = SPECIES.find(x => x.id === base);
  SPECIES.push({...b, lib: undefined, scFrom: o.noSC ? null : base, ...o});
}
// Dáng thật của từng loài (tham khảo hình cây ngoài đời): đường bao tán cho bộ mọc cành, số thân, độ cao thân trơn, nét cọ lá
// shape: ell (trứng), dome (vòm sát đáy), umbrella (ô dù), cone (chóp), egg (rộng phía trên), clumps (nhiều cụm mây), tiers (tầng)
// brush: 7 lá khía (mặc định), 3 lá đơn to bản, 2 lá kép li ti, 1 cụm lá dày, 8 lá kim; strip: sợi lá rủ
const FORM = {
  oak: {tf: .3, sc: {shape: 'clumps', k: 7, br: .5, cy: .58, rx: .62, ry: .36, n: 750}},
  cherry: {tf: .3, sc: {shape: 'umbrella', th: .6, cy: .62, rx: .62, ry: .28, n: 600, vase: 1.3}},
  mai: {tf: .22, brush: 3, sc: {cy: .55, rx: .5, ry: .42, n: 380, stems: 3, splay: .45}},
  flame: {tf: .4, brush: 2, fl: {c: ['#e8402a', '#f36b2e'], p: 5, n: 520, s: .13, k: 3}, sc: {shape: 'umbrella', th: .5, cy: .74, rx: .95, ry: .25, n: 800}},
  maple: {sc: {shape: 'egg', cy: .6, rx: .5, ry: .42, n: 700}},
  ginkgo: {brush: 1},
  crape: {brush: 3},
  bang: {brush: 3, whorls: 4, perW: 4, depth: 2, br: 5, ld: 6, latLen: .6, ang: 1.5, ang2: .55, trop: [0, -.05, .02, .05], upturn: false, ls: .36},
  banyan: {tf: .3, brush: 1, ld: 12, sc: {shape: 'dome', cy: .52, rx: .85, ry: .42, n: 800}},
  pine: {fb: .4, whorls: 7, perW: 4, latLen: .34, ang: 1.2, trop: [0, .15, .25, .3], curl: .25},
  cypress: {fb: .02, h: [5, 6], whorls: 18, latLen: .1, ang: .35, ang2: .4, ld: 14, brush: 1},
  spruce: {fb: .03, whorls: 16, perW: 6, latLen: .3, ang: 1.55, ang2: 1, trop: [0, -.35, -.15, 0], upturn: true, lcol: ['#2c4f4f', '#36605c', '#46706a']},
  araucaria: {fb: .1, h: [5, 6], whorls: 12, perW: 5, latLen: .18, ang: 1.55},
  juniper: {arch: 'dec', tf: .15, curl: .9, brush: 1, sc: {shape: 'clumps', k: 6, br: .36, cy: .55, rx: .42, ry: .4, n: 420, trop: .05}},
  redwood: {fb: .45, h: [5.8, 6.8], r: .22, whorls: 12, latLen: .16, ang: 1.4},
  casuarina: {fb: .3, h: [4.6, 5.6], strip: 1.6, ls: .2, whorls: 9, perW: 3, latLen: .3, trop: [0, .1, -.25, -.45, -.5]},
  eucalyptus: {arch: 'dec', tf: .5, h: [5, 6], brush: 3, lw: .3, ld: 14, ls: .2, lcol: ['#5f8577', '#6c9384', '#7fa292'], sc: {shape: 'clumps', k: 4, br: .45, cy: .74, rx: .34, ry: .22, n: 450, trop: .15}},
  poplar: {arch: 'dec', tf: .1, ld: 16, ls: .16, brush: 3, sc: {cy: .54, rx: .2, ry: .46, n: 900, trop: .35}},
  beech: {tf: .2, brush: 3, ld: 11, sc: {cy: .55, rx: .62, ry: .44, n: 800, yMin: .12}},
  elm: {tf: .3, sc: {shape: 'umbrella', th: .7, vase: 2.4, cy: .66, rx: .62, ry: .32, n: 650}},
  walnut: {tf: .35, brush: 2, sc: {cy: .62, rx: .58, ry: .32, n: 480}},
  lim: {tf: .48, h: [4.2, 5], brush: 1, sc: {shape: 'clumps', k: 5, br: .5, cy: .7, rx: .45, ry: .27, n: 650}},
  xacu: {tf: .42, h: [4.4, 5.2], brush: 1, sc: {shape: 'dome', cy: .55, rx: .8, ry: .42, n: 850}},
  bodhi: {tf: .28, brush: 3, ls: .2, sc: {shape: 'dome', cy: .48, rx: .75, ry: .46, n: 800}},
  agarwood: {tf: .3, brush: 3, sc: {cy: .62, rx: .26, ry: .36, n: 450}},
  olive: {tf: .3, curl: .9, brush: 3, ld: 12, sc: {shape: 'clumps', k: 6, br: .4, cy: .6, rx: .5, ry: .3, n: 520, stems: 2, splay: .22}},
  apple: {tf: .25, brush: 3, sc: {cy: .5, rx: .58, ry: .3, n: 520, vase: 1.1}},
  orange: {tf: .15, brush: 1, sc: {cy: .48, rx: .44, ry: .42, n: 800, yMin: .08}},
  pomelo: {tf: .22, brush: 3, sc: {cy: .55, rx: .5, ry: .38, n: 650}},
  starfruit: {tf: .18, brush: 2, sc: {shape: 'dome', cy: .4, rx: .6, ry: .48, n: 650, trop: -.05, stems: 2}},
  jackfruit: {tf: .3, brush: 3, ls: .22, sc: {shape: 'egg', cy: .6, rx: .38, ry: .4, n: 700}},
  tamarind: {tf: .3, brush: 2, sc: {shape: 'dome', cy: .55, rx: .7, ry: .42, n: 800}},
  peach: {tf: .2, sc: {cy: .55, rx: .52, ry: .32, n: 340, vase: 1.7, stems: 2, splay: .35}},
  plum: {tf: .2, curl: .9, sc: {shape: 'clumps', k: 5, br: .35, cy: .58, rx: .5, ry: .38, n: 300, stems: 2}},
  magnolia: {tf: .12, brush: 3, ls: .24, sc: {shape: 'cone', cp: .55, cy: .55, rx: .42, ry: .45, n: 650}},
  bauhinia: {tf: .32, brush: 3, sc: {shape: 'umbrella', th: .6, cy: .62, rx: .55, ry: .3, n: 550}},
  bombax: {fb: .4, whorls: 5, perW: 3, latLen: .4, ld: 1, brush: 3},
  milkwood: {fb: .2, h: [4.6, 5.4], whorls: 8, perW: 6, latLen: .26, brush: 3},
  sua: {tf: .38, brush: 2, sc: {shape: 'umbrella', th: .55, cy: .66, rx: .68, ry: .28, n: 600}},
  cassia: {tf: .38, brush: 3, fl: {c: ['#ffd21f', '#ffe45a'], p: 5, n: 480, s: .09, k: 4}, sc: {cy: .62, rx: .42, ry: .32, n: 420}},
  tabebuia: {tf: .4, ld: 3, sc: {shape: 'egg', cy: .64, rx: .42, ry: .3, n: 380}},
  jacaranda: {tf: .38, brush: 2, fl: {c: ['#8a7ad8', '#a99aeb'], p: 5, n: 640, s: .13, k: 4}, sc: {shape: 'umbrella', th: .5, cy: .7, rx: .75, ry: .26, n: 650, vase: 1.6}},
  camellia: {tf: .08, brush: 1, ld: 10, sc: {shape: 'cone', cp: .5, cy: .5, rx: .44, ry: .46, n: 900, yMin: .06, stems: 2, splay: .2}},
  frangipani: {brush: 3},
  locvung: {brush: 3, trop: [0, .2, -.6, -1.2, -1.4], tipLen: 1.3},
  baobab: {swell: .6, r: .3, brush: 3},
  sophora: {tf: .3, brush: 2, sc: {cy: .6, rx: .56, ry: .36, n: 700}},
};
for (const sp of SPECIES) if (FORM[sp.id]) Object.assign(sp, FORM[sp.id]);
const LEGACY_SPECIES = 12; // số loài trước khi có cổ thụ màu nước: cây đã gieo giữ nguyên loài cũ
const FX_NAMES = ['Đom đóm','Phấn hoa','Cánh hoa bay','Sương lấp lánh','Ánh trăng','Bong bóng gió'];

/* ---------- Đọc lời tâm sự (cục bộ, không gửi đi) ---------- */
const norm = s => ' ' + String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
function textFeatures(s) {
  const t = norm(s), words = t.trim() ? t.trim().split(' ').length : 0;
  const sents = String(s || '').split(/[.!?…\n]+/).filter(x => x.trim()).length || 1;
  const themes = {}, hits = {};
  for (const sp of SPECIES) for (const k of sp.kw) if (t.includes(' ' + k + ' ')) { themes[sp.id] = (themes[sp.id] || 0) + 1; (hits[sp.id] = hits[sp.id] || []).push(k); }
  return {words, avgLen: words / sents, excl: (String(s).match(/!/g) || []).length / sents, ques: (String(s).match(/\?/g) || []).length / sents, themes, hits};
}
// Suy ra loài cây: từ khóa chủ đề + nhịp câu + đặc trưng giọng nói. Là ánh xạ sáng tạo, không phải đánh giá tâm lý.
function infer(story, voice, nSp = SPECIES.length, ai = null) {
  const tf = textFeatures(story), key = norm(story) + '|' + (voice ? [voice.energy, voice.pitch, voice.pitchVar].join(',') : '');
  const R = rng(hashStr('infer|' + key));
  const style = {energy: clamp(.35 + tf.excl * .6), softness: clamp(tf.avgLen / 22), rhythm: clamp(1 - tf.avgLen / 28), pitchVar: clamp(.3 + tf.ques * .6), stability: clamp(.4 + tf.avgLen / 40)};
  const v = voice ? {...voice, pitchHigh: clamp(((voice.pitch || 180) - 90) / 220)} : null;
  const raw = SPECIES.slice(0, nSp).map(sp => {
    let s = (tf.themes[sp.id] || 0) * 2.2, d = 0, n = 0;
    for (const k in sp.vp) { const x = v ? v[k] : style[k]; if (x == null) continue; d += (x - sp.vp[k]) ** 2; n++; }
    if (n) s += (1 - Math.sqrt(d / n)) * (v ? 1.8 : .9);
    return s + R() * .35;
  });
  const ex = raw.map(s => Math.exp(s * .9)), sum = ex.reduce((a, b) => a + b, 0);
  let ps = ex.map(x => x / sum);
  // Cây lắng nghe (AI) đọc cả ý ngầm của lời kể lúc gieo hạt: trộn điểm của AI với cách đọc trên máy
  if (ai) { const a = SPECIES.slice(0, nSp).map(sp => clamp(+ai[sp.id] || 0) ** 2), as = a.reduce((x, y) => x + y, 0); if (as > 0) ps = ps.map((x, i) => .35 * x + .65 * a[i] / as); }
  const rank = SPECIES.slice(0, nSp).map((sp, i) => ({i, p: ps[i]})).sort((a, b) => b.p - a.p);
  return {sp: rank[0].i, rank, tf, style, v, seed: hashStr('seed|' + key)};
}

// valence: trầm(-) ↔ tươi(+); arousal: lắng(-) ↔ sôi nổi(+)
const EMOS = [
  {id:'joy', n:'Vui', c:'#f7c844', v:.8, a:.55, leaf:'#e8c547', fx:'sun', sky:['#ffe9b8','#fff6e0'],
   r:['Cây rung rinh như đang cười cùng bạn. Một giọt nắng vừa đọng trên cành.','Niềm vui của bạn làm cành vươn lên cao thêm chút nữa.']},
  {id:'calm', n:'Bình yên', c:'#7fcdb5', v:.6, a:-.5, leaf:'#9ad4c0', fx:'fireflies', sky:['#d8efe6','#f2f7ef'],
   r:['Cây thở chậm cùng bạn. Đom đóm bắt đầu bay quanh tán lá.','Một khoảng lặng đẹp. Tán cây khép lại ấm áp.']},
  {id:'grateful', n:'Biết ơn', c:'#ef9fb3', v:.7, a:0, leaf:'#e9a3b0', fx:'petals', sky:['#fbe1e6','#fdf3ef'],
   r:['Cảm ơn bạn đã kể. Vài cánh hoa hồng phấn vừa bay lên.','Lòng biết ơn đọng lại thành một giọt màu hồng trên cành.']},
  {id:'excited', n:'Hào hứng', c:'#f4895f', v:.7, a:.9, leaf:'#f08a5d', fx:'sparks', sky:['#ffd9c4','#fff1e4'],
   r:['Tán lá mở rộng như dang tay. Phấn hoa lấp lánh khắp nơi!','Năng lượng của bạn làm cành tỏa ra xa hơn.']},
  {id:'sad', n:'Buồn', c:'#7fa7e0', v:-.6, a:-.4, leaf:'#9fbad6', fx:'rain', sky:['#d3dfee','#eef2f7'],
   r:['Cảm ơn bạn đã tin cây. Cành rủ xuống gần bạn hơn, như một cái ôm.','Mưa nhẹ tưới cho rễ. Buồn cũng là một phần của lớn lên.']},
  {id:'anxious', n:'Lo lắng', c:'#a994d6', v:-.5, a:.6, leaf:'#b6a6d9', fx:'wind', sky:['#e2dcf2','#f3f0f8'],
   r:['Gió đang thổi, nhưng rễ cây vẫn vững. Thở chậm cùng cây một chút nhé.','Cây giữ lấy điều bạn lo. Bạn không phải mang nó một mình.']},
  {id:'angry', n:'Bực bội', c:'#df6a50', v:-.7, a:.8, leaf:'#c8553d', fx:'embers', sky:['#f6d3c8','#fbeee8'],
   r:['Cây nhận hết. Vài chiếc lá đổi sang màu phong đỏ, rất đẹp.','Ngọn lửa nhỏ đã thành than hồng ấm dưới gốc cây.']},
  {id:'tired', n:'Mệt', c:'#b6a48f', v:-.3, a:-.8, leaf:'#c9a27a', fx:'stars', sky:['#e3dccf','#f2eee6'],
   r:['Nghỉ ngơi cũng là chăm sóc. Cây sẽ thức cùng bạn khi bạn sẵn sàng.','Trời chạng vạng quanh cây. Ngủ ngon nhé.']},
];
const EMO = Object.fromEntries(EMOS.map(e => [e.id, e]));

/* ---------- Cây tự cảm nhận tâm trạng: người chơi không chọn cảm xúc ---------- */
// Bộ đọc trên máy: dùng khi không bật AI, mất mạng hoặc máy chủ lỗi
const FEEL_KW = {
  joy: ['vui','vui vẻ','hạnh phúc','cười','tuyệt vời','sướng','yêu đời','phấn khởi','hài lòng','mừng','niềm vui','thành công','đẹp quá','thích quá','vui quá','ngon quá'],
  calm: ['bình yên','yên bình','thư thái','thong thả','an yên','an nhiên','thảnh thơi','dễ chịu','thanh thản','êm đềm','tĩnh lặng','nhẹ nhõm','thoải mái','ổn','chill','đi dạo','ngắm'],
  grateful: ['cảm ơn','cám ơn','biết ơn','may mắn','trân trọng','nhờ có','quý giá','được giúp','tri ân','ơn'],
  excited: ['háo hức','hào hứng','phấn khích','nôn nóng','không thể chờ','sắp được','cuối cùng cũng','wow','tuyệt quá','mong quá','đỉnh','quá đã'],
  sad: ['buồn','khóc','nước mắt','cô đơn','tủi','thất vọng','chán','mất','chia tay','tổn thương','đau lòng','trống rỗng','hụt hẫng','một mình','nhớ','tiếc','thất bại','rớt'],
  anxious: ['lo','lo lắng','sợ','hồi hộp','bất an','căng thẳng','áp lực','stress','deadline','rối','hoảng','sợ hãi','không biết phải','bế tắc','run','thi'],
  angry: ['bực','tức','giận','điên','khó chịu','ghét','cáu','bực mình','bất công','ức','phát điên','chửi','cãi nhau','bực bội'],
  tired: ['mệt','mệt mỏi','kiệt sức','buồn ngủ','uể oải','đuối','oải','thức khuya','mất ngủ','rã rời','muốn nghỉ','ngủ','đau đầu','ốm','bệnh'],
};
const FEEL_W = {nhớ: .6, ngủ: .5, mất: .6, thi: .6, lo: .8, ơn: .5, ổn: .5, ngắm: .5, 'đi dạo': .6, cười: .8};
const POS = new Set(['joy','calm','grateful','excited']);
const INTENS = ['rất','quá','lắm','cực','vô cùng','siêu','thật sự','cực kỳ','kinh khủng','muốn xỉu','ghê'];
const CRISIS = ['muốn chết','tự tử','tự sát','không muốn sống','chẳng muốn sống','chán sống','không thiết sống','tự làm đau','rạch tay','kết thúc tất cả','biến mất mãi mãi','không muốn tồn tại','nhảy lầu'];
const isCrisis = s => { const t = norm(s); return CRISIS.some(k => t.includes(' ' + k + ' ')); };
const CRISIS_MSG = 'Cây rất lo cho bạn. Bạn không phải chịu điều này một mình. Hãy nói ngay với một người thân bạn tin, và nếu bạn đang gặp nguy hiểm, gọi 115. Cây vẫn ở đây chờ bạn.';
const voiceArousal = v => v ? clamp((v.energy ?? .5) * .5 + (v.rhythm ?? .5) * .3 + (v.pitchVar ?? .4) * .2) * 2 - 1 : null;
function feelLocal(text, voice) {
  const t = norm(text), sc = {}; let hits = 0;
  for (const [em, ks] of Object.entries(FEEL_KW)) for (const k of ks) {
    let i = t.indexOf(' ' + k + ' ');
    while (i >= 0) {
      const before = t.slice(Math.max(0, i - 16), i + 1), neg = /(không|chẳng|chả|chưa|hết|đâu có|không còn)( còn| được| thấy)? $/.test(before);
      const w = FEEL_W[k] || 1, to = neg ? (POS.has(em) ? 'sad' : 'calm') : em;
      sc[to] = (sc[to] || 0) + w * (neg && !POS.has(em) ? .4 : 1); hits++;
      i = t.indexOf(' ' + k + ' ', i + k.length + 1);
    }
  }
  const ar = voiceArousal(voice);
  // Giọng nói nghiêng cán cân giữa các cảm xúc gần nhau
  if (ar != null) for (const e of EMOS) if (sc[e.id]) sc[e.id] += .35 * (1 - Math.abs(ar - e.a));
  let emotion = Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0];
  if (!emotion) emotion = ar == null ? 'calm' : ar > .35 ? 'excited' : ar < -.45 ? 'tired' : 'calm';
  const nI = INTENS.reduce((n, k) => n + (t.includes(' ' + k + ' ') ? 1 : 0), 0), ex = (String(text).match(/!/g) || []).length;
  const lvl = (sc[emotion] || .5) + nI * .8 + Math.min(2, ex) * .4 + (voice ? Math.abs(voice.energy - .5) : 0);
  const crisis = isCrisis(text); if (crisis) emotion = 'sad';
  const e = EMO[emotion];
  return {emotion, intensity: crisis || lvl > 2.5 ? 3 : lvl > 1.1 ? 2 : 1, valence: e.v, arousal: ar ?? e.a, crisis, reply: '', by: 'local'};
}
// Cây lắng nghe (AI): gọi qua máy chủ trung gian (server/worker.js), máy chủ đó giữ khóa API (SubQ/DeepSeek...)
// Địa chỉ máy chủ gắn sẵn lúc build (biến LG_AI_URL của kho GitHub), người chơi không thấy và không phải cài gì
const aiUrl = () => window.LG_AI_URL || '';
const aiOn = () => !!aiUrl();
async function aiAsk(mode, text, voice, day) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), mode === 'seed' ? 25000 : 18000);
  try {
    const r = await fetch(aiUrl(), {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({mode, text: String(text || '').slice(0, 4000), voice, day, ...(mode === 'seed' ? {catalog: SPECIES.map(x => `${x.id}: ${x.n} — ${x.trait}`)} : {})}), signal: ctl.signal});
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !EMO[d.emotion]) throw Object.assign(new Error(d.error || 'ai ' + r.status), {code: d.error});
    return {emotion: d.emotion, intensity: [1, 2, 3].includes(d.intensity) ? d.intensity : 2, valence: +d.valence || 0, arousal: +d.arousal || 0, crisis: !!d.crisis, reply: String(d.reply || '').slice(0, 400), species: d.species, by: 'ai'};
  } finally { clearTimeout(to); }
}
if (aiOn()) $('#privNote').textContent = 'Cây và ký ức nằm trong máy này. Để cảm nhận bạn, lời tâm sự được gửi đến máy chủ của Living Garden và không được lưu lại ở đó.';
async function feel(text, voice, day) {
  let f = feelLocal(text, voice);
  if (aiOn()) { try { const a = await aiAsk('checkin', text, voice, day); f = {...a, crisis: a.crisis || f.crisis}; } catch (e) { /* lặng lẽ dùng bộ đọc trên máy */ } }
  return f;
}

const STAGES = [[1,'Thức giấc'],[3,'Nảy mầm'],[7,'Lớn lên'],[14,'Đơm nụ'],[21,'Nở hoa'],[30,'Kết trái'],[31,'Tiến hóa']];
const MILESTONES = [
  [1,'First Whisper','Hạt giống nghe giọng bạn lần đầu'],[3,'First Hello','Mầm nhú lên chào bạn'],
  [7,'First Memory','Tuần đầu tiên, cành bắt đầu phân hóa'],[10,'Rainy Day','Một ngày mưa dịu'],
  [14,'Secret Bud','Nụ đầu tiên xuất hiện'],[18,'Moonlight Song','Hát cho cây dưới trăng'],
  [21,'First Bloom','Hoa đầu tiên nở'],[25,'Golden Hour','Giờ vàng trong vườn'],
  [30,'Harvest Festival','Kết trái, hạt giống mới ra đời'],[60,'Tầng cành mới','Một tầng cành non mọc thêm'],
  [90,'Cây trưởng thành','Thân dày, tán đầy'],[180,'Cổ thụ nhỏ','Nửa năm cùng nhau'],
];
const stageOf = d => { let s = STAGES[0][1]; for (const [k, n] of STAGES) if (d >= k) s = n; return s; };

/* ---------- Lưu trữ cục bộ ---------- */
const KEY = 'livingGarden.v1';
let mem = null;
const store = {
  load() { try { const s = localStorage.getItem(KEY); return s ? migrate(JSON.parse(s)) : mem; } catch (e) { return mem; } },
  save(d) { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} },
  wipe() { mem = null; try { localStorage.removeItem(KEY); } catch (e) {} },
};
function migrate(d) {
  if (!d || !d.plant) return null; d.version = d.version || 1; d.checkins = d.checkins || []; d.settings = d.settings || {}; d.settings.dayOff = 0; delete d.settings.style;
  // Cây gieo trước khi có loài thứ 13 giữ nguyên loài đã suy ra từ 12 loài cũ
  if (!d.plant.spId) d.plant.spId = SPECIES[infer(d.plant.story || d.plant.seed || '', d.plant.voice, LEGACY_SPECIES).sp].id;
  return d;
}
let S = null; // trạng thái

/* ---------- Voice DNA ---------- */
function pitchOf(buf, sr) {
  const N = buf.length, minL = Math.floor(sr / 900), maxL = Math.min(Math.floor(sr / 75), N >> 1);
  let best = 0, bestL = 0, e0 = 0;
  for (let i = 0; i < N - maxL; i += 2) e0 += buf[i] * buf[i];
  if (e0 < 1e-6) return 0;
  for (let L = minL; L < maxL; L++) {
    let s = 0;
    for (let i = 0; i < N - maxL; i += 2) s += buf[i] * buf[i + L];
    if (s > best) { best = s; bestL = L; }
  }
  return best / e0 > 0.55 && bestL ? sr / bestL : 0;
}
class VoiceAcc {
  constructor() { this.t = 0; this.vt = 0; this.rms = 0; this.n = 0; this.p = []; this.on = 0; this.prev = false; this.zcr = 0; this.level = 0; }
  push(buf, sr, dt) {
    let s = 0, z = 0;
    for (let i = 0; i < buf.length; i++) { s += buf[i] * buf[i]; if (i && (buf[i] >= 0) !== (buf[i - 1] >= 0)) z++; }
    const r = Math.sqrt(s / buf.length); this.level = r; this.t += dt;
    const v = r > 0.012;
    if (v) { this.vt += dt; this.rms += r; this.n++; this.zcr += z / buf.length; if (this.n % 2 === 0) { const p = pitchOf(buf, sr); if (p) this.p.push(p); } }
    if (v && !this.prev) this.on++;
    this.prev = v;
  }
  result() {
    if (this.vt < 0.6) return null;
    const mr = this.rms / this.n, ps = this.p.slice().sort((a, b) => a - b), med = ps[ps.length >> 1] || 0;
    let sd = 0;
    if (ps.length > 3) { const st = ps.map(p => 12 * Math.log2(p / med)); const m = st.reduce((a, b) => a + b, 0) / st.length; sd = Math.sqrt(st.reduce((a, b) => a + (b - m) ** 2, 0) / st.length); }
    return {
      energy: +clamp((20 * Math.log10(mr) + 45) / 35).toFixed(3),
      pitch: Math.round(med), pitchVar: +clamp(sd / 5).toFixed(3),
      rhythm: +clamp(this.on / Math.max(1, this.t) / 3).toFixed(3),
      softness: +clamp(1 - (this.zcr / this.n) * 7).toFixed(3),
      voiced: +this.vt.toFixed(1), stability: +clamp(1 - sd / 6).toFixed(3),
    };
  }
}
async function analyzeFile(file) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC(); const ab = await ac.decodeAudioData(await file.arrayBuffer()); ac.close && ac.close();
  const d = ab.getChannelData(0), sr = ab.sampleRate, N = 2048, acc = new VoiceAcc();
  const frames = Math.floor(d.length / N), step = Math.max(1, Math.floor(frames / 700));
  for (let f = 0; f < frames; f += step) acc.push(d.subarray(f * N, f * N + N), sr, N / sr * step);
  return acc.result();
}
let live = null; // {ctx, an, buf, acc, stream}
async function startMic() {
  const stream = await navigator.mediaDevices.getUserMedia({audio: true});
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const an = ctx.createAnalyser(); an.fftSize = 2048; ctx.createMediaStreamSource(stream).connect(an);
  live = {ctx, an, stream, buf: new Float32Array(2048), acc: new VoiceAcc()};
}
function stopMic() { if (!live) return null; const r = live.acc.result(); live.stream.getTracks().forEach(t => t.stop()); live.ctx.close(); live = null; return r; }
function meters(el, v) {
  if (!v) { el.innerHTML = '<p class="small">Chưa nghe đủ tiếng (cần ít nhất 1 giây có tiếng).</p>'; return; }
  const rows = [['Năng lượng', v.energy], ['Biến thiên cao độ', v.pitchVar], ['Nhịp', v.rhythm], ['Độ mềm', v.softness], ['Ổn định', v.stability]];
  el.innerHTML = rows.map(([n, x]) => `<div class="meter"><span>${n}</span><div class="mbar"><i style="width:${Math.round(x * 100)}%"></i></div><span>${Math.round(x * 100)}</span></div>`).join('') +
    `<p class="small">Cao độ trung bình ${v.pitch || '–'} Hz · ${v.voiced} giây có tiếng</p>`;
}

/* ---------- Genome ---------- */
// Bộ gen nền: loài + biến thể liên tục, suy ra từ lời tâm sự lúc gieo hạt và giọng nói. Không có lựa chọn dáng thủ công.
function makeGenome(p, forceSp) {
  const inf = infer(p.story || p.seed || '', p.voice, SPECIES.length, p.aiSp), fixed = p.spId ? SPECIES.findIndex(x => x.id === p.spId) : -1, si = forceSp != null ? forceSp : fixed >= 0 ? fixed : inf.sp, sp = SPECIES[si];
  const R = rng(inf.seed), v = inf.v || inf.style, tf = inf.tf;
  const G = {
    sp: si, seed: String(inf.seed), inf,
    height: lerp(sp.h[0], sp.h[1], R()) * (.88 + (v.energy || .5) * .24),
    radius: sp.r * (.85 + R() * .3),
    depth: sp.depth, branches: sp.br + (R() < .3 ? 1 : 0) - ((v.rhythm || .5) < .2 ? 1 : 0),
    angle: sp.ang * (.9 + R() * .2) * (.92 + clamp(tf.excl) * .16),
    angle2: sp.ang2 * (.85 + R() * .3),
    lenRatio: sp.lr * (.95 + R() * .1),
    curl: sp.curl * (.75 + (v.pitchVar || .4) * .6 + clamp(tf.ques) * .2),
    firstBranch: (sp.fb != null ? sp.fb : sp.arch === 'dec' ? .55 : .22) + R() * .12,
    leafSize: sp.ls * (.88 + (v.softness || .5) * .24),
    leafDensity: sp.ld * (.8 + Math.min(1, tf.words / 120) * .4),
    hue: (R() - .5) * .04, lean: (R() - .5) * .12, az0: R() * 6.28,
    effect: Math.floor(R() * 6), sway: (sp.sway || (sp.id === 'willow' || sp.id === 'birch' ? 1.4 : 1)) * (.8 + R() * .4),
  };
  G.rarity = Math.round(clamp((1 - inf.rank[0].p) * .6 + R() * .4) * 100);
  return G;
}

/* ---------- Cảm xúc & tăng trưởng ---------- */
const nowT = () => Date.now() + (S ? (S.settings.dayOff || 0) * DAY : 0);
const dayIndex = (t, c) => Math.floor((t - c) / DAY) + 1;
function climate(list, at) {
  let w = 0, v = 0, a = 0; const dist = {};
  for (const c of list) {
    if (c.ts > at) continue;
    const k = c.intensity * Math.pow(0.5, (at - c.ts) / (3 * DAY)), e = EMO[c.emotion];
    let ar = e.a; if (c.voice) ar = ar * .7 + (c.voice.energy * 2 - 1) * .3;
    w += k; v += k * e.v; a += k * ar; dist[c.emotion] = (dist[c.emotion] || 0) + k;
  }
  if (!w) return {v: 0, a: 0, dist: {}, top: null, w: 0};
  for (const k in dist) dist[k] /= w;
  const top = Object.keys(dist).sort((x, y) => dist[y] - dist[x])[0];
  return {v: v / w, a: a / w, dist, top, w};
}
function stats(at) {
  const created = S.plant.createdAt, d = dayIndex(at, created), list = S.checkins.filter(c => c.ts <= at);
  const perDay = {}; list.forEach(c => { const k = dayIndex(c.ts, created); perDay[k] = (perDay[k] || 0) + 1; });
  const pts = Object.values(perDay).reduce((s, n) => s + Math.min(3, n), 0); // tối đa 3 điểm/ngày
  const careN = clamp(pts / (Math.min(d, 30) * 1.5));
  const maxG = 100 * Math.min(d, 30) / 30, growth = maxG * (0.85 + 0.15 * careN);
  const recent = list.filter(c => at - c.ts < 3 * DAY).length;
  const voices = list.filter(c => c.voice);
  const melody = voices.length ? clamp(voices.reduce((s, c) => s + c.voice.voiced, 0) / 120) * 60 + voices.reduce((s, c) => s + c.voice.stability, 0) / voices.length * 40 : 0;
  return {
    day: d, growth, care: careN * 100, vitality: 60 + clamp(recent / 4) * 40,
    bond: clamp(Math.log2(1 + list.length + 3 * list.filter(c => c.memory).length) / 7) * 100,
    melody, rarity: S.genome.rarity, todayCount: perDay[d] || 0,
  };
}

/* ---------- Renderer 3D ---------- */
const canvas = $('#cv'), stage = $('#stage');
let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true}); }
catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="card" style="position:absolute;left:16px;top:120px">Trình duyệt không hỗ trợ WebGL nên không vẽ được cây 3D.</div>'); }
const MOBILE = Math.min(screen.width, screen.height) < 700;
if (renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
}
// Three.js 0.187 tự quản lý màu: mã hex là sRGB, được đổi sang tuyến tính khi tính ánh sáng
const lin = c => new THREE.Color(c);
const sRGB = t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const PI = Math.PI; // ánh sáng vật lý: cường độ cũ × π
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.05, 140);
const U = {uT: {value: 0}, uAmp: {value: 0.04}, uFlutter: {value: 0.2}, uH: {value: 3}};
const hemi = new THREE.HemisphereLight(lin('#cfe3ff'), lin('#5b6b3c'), 1.0 * PI); scene.add(hemi);
const SUN_DIR = new THREE.Vector3(.55, .75, .45).normalize();
const sun = new THREE.DirectionalLight(lin('#fff1d8'), 2.6 * PI); sun.position.copy(SUN_DIR).multiplyScalar(14); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
const rim = new THREE.DirectionalLight(lin('#bcd6ff'), .45 * PI); rim.position.set(-4, 3, -5); scene.add(rim);

const CROWN = {uCrown: {value: new THREE.Vector3(0, 2, 0)}, uCrownR: {value: new THREE.Vector3(1.5, 1.2, 1.5)}};
function windMat(params, flutter, foliage) {
  params = {...params};
  for (const k of ['color', 'emissive']) if (params[k] != null) params[k] = lin(params[k]);
  const m = new THREE.MeshStandardMaterial(params);
  if (foliage) m.defines = {FOLIAGE: ''};
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, CROWN, {uFW: {value: flutter}});
    sh.vertexShader = 'uniform float uT,uAmp,uFlutter,uH,uFW; uniform vec3 uCrown,uCrownR;\n' + sh.vertexShader
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      #ifdef FOLIAGE
      // Pháp tuyến hình cầu: cả tán được chiếu sáng như một khối mềm thay vì hàng nghìn mảnh phẳng
      vec3 cp = (instanceMatrix * vec4(position, 1.0)).xyz - uCrown;
      transformedNormal = normalize(mix(normalize(transformedNormal), normalize(normalMatrix * (cp / uCrownR)), 0.78));
      #endif`)
      .replace('#include <project_vertex>', `
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
      #endif
      wp = modelMatrix * wp;
      float h = clamp((wp.y - 0.15) / uH, 0.0, 1.6); float s = h * h;
      wp.x += (sin(uT * 1.3 + wp.y * 0.8) * 0.6 + sin(uT * 2.9 + wp.z * 2.0) * 0.25) * uAmp * s;
      wp.z += cos(uT * 1.1 + wp.x * 0.9) * 0.45 * uAmp * s;
      wp.y += sin(uT * 7.0 + wp.x * 13.0 + wp.z * 7.0) * uFlutter * uFW * 0.03 * s;
      vec4 mvPosition = viewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`);
    if (foliage) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace('#include <opaque_fragment>', `
      // Lá xuyên sáng khi nhìn ngược nắng (GPU Gems 3, ch.4): ngả vàng ấm
      float bl = pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.0), 3.0);
      vec3 trans = vec3(diffuseColor.g * 0.9, diffuseColor.g, diffuseColor.g * 0.25);
      outgoingLight += trans * bl * directionalLights[0].color * 0.55 / 3.14159;
      #include <opaque_fragment>`);
  };
  return m;
}
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// Bản đồ pháp tuyến sinh từ độ sáng ảnh (Sobel): gân lá, vân vỏ nổi khối khi có nắng
function normalFrom(src, strength) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, [c, g] = cnv(w, h), out = g.createImageData(w, h);
  const L = (x, y) => { x = (x + w) % w; y = (y + h) % h; const i = (y * w + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 765; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (L(x + 1, y) - L(x - 1, y)) * strength, dy = (L(x, y + 1) - L(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * .5 + .5) * 255; out.data[i + 1] = (dy / l * .5 + .5) * 255; out.data[i + 2] = (1 / l * .5 + .5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// Vỏ cây: vân dọc, mảng vảy, vỏ trắng bạch dương, vỏ loang
const barkCache = {};
function barkTex(kind, col) {
  const key = kind + col; if (barkCache[key]) return barkCache[key];
  const [c, g] = cnv(128, 256), R = rng(hashStr(key)), base = new THREE.Color(col);
  const sh = (l, a = 1) => { const k = base.clone().offsetHSL(0, 0, l); return `rgba(${k.r * 255 | 0},${k.g * 255 | 0},${k.b * 255 | 0},${a})`; };
  g.fillStyle = col; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = sh((R() - .5) * .12, .5); g.fillRect(R() * 128, R() * 256, 2, 2 + R() * 6); }
  if (kind === 'furrow') for (let i = 0; i < 34; i++) {
    let x = R() * 128; g.strokeStyle = sh(-.16 - R() * .08, .9); g.lineWidth = 1.5 + R() * 3; g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= 256; y += 16) { x += (R() - .5) * 8; g.lineTo(x, y); } g.stroke();
    g.strokeStyle = sh(.08, .4); g.lineWidth = 1; g.beginPath(); g.moveTo(x + 3, 0); g.lineTo(x + 3 + (R() - .5) * 10, 256); g.stroke();
  }
  if (kind === 'plate') for (let y = 0; y < 256; y += 18 + R() * 10) for (let x = -10; x < 128; x += 22 + R() * 14) {
    g.fillStyle = sh((R() - .3) * .14); g.fillRect(x + 2, y + 2, 20 + R() * 8, 14 + R() * 8);
    g.strokeStyle = sh(-.25, .8); g.lineWidth = 2; g.strokeRect(x + 2, y + 2, 20, 14);
  }
  if (kind === 'birch') { for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(30,28,26,${.5 + R() * .5})`; g.fillRect(R() * 128, R() * 256, 6 + R() * 26, 1.5 + R() * 3); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,36,32,.8)'; g.beginPath(); g.ellipse(R() * 128, R() * 256, 6 + R() * 10, 3 + R() * 5, 0, 0, 7); g.fill(); } }
  if (kind === 'banded') for (let i = 0; i < 60; i++) { g.fillStyle = sh(.14, .7); g.fillRect(R() * 128, R() * 256, 8 + R() * 18, 1.5); }
  if (kind === 'smooth' || kind === 'mottled') for (let i = 0; i < (kind === 'mottled' ? 40 : 14); i++) {
    g.fillStyle = sh((R() - .5) * (kind === 'mottled' ? .3 : .12), .6); g.beginPath(); g.ellipse(R() * 128, R() * 256, 6 + R() * 16, 8 + R() * 22, 0, 0, 7); g.fill();
  }
  const t = sRGB(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = {normal: normalFrom(c, 4)}; return barkCache[key] = t;
}

// Lá: vẽ trên canvas (gân, răng cưa, thùy), dùng alphaTest để có viền thật
const leafCache = {};
function leafTex(type) {
  if (leafCache[type]) return leafCache[type];
  const [c, g] = cnv(256, 512), R = rng(hashStr('leaf' + type));
  g.scale(2, 2); g.translate(64, 252);
  const fill = () => {
    const gr = g.createLinearGradient(-50, 0, 50, 0); gr.addColorStop(0, '#c4c4c4'); gr.addColorStop(.45, '#f2f2f2'); gr.addColorStop(.55, '#ffffff'); gr.addColorStop(1, '#cfcfcf');
    g.fillStyle = gr; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '90,90,90'},${.05 + R() * .07})`; g.beginPath(); g.arc((R() - .5) * 130, -R() * 250, 1 + R() * 4, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,70,70,.35)'; g.lineWidth = 3; g.stroke(); g.restore();
  };
  const vein = (n, w) => {
    g.strokeStyle = 'rgba(255,255,240,.55)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -236); g.stroke(); g.lineWidth = 1.1;
    for (let i = 1; i < n; i++) { const y = -i * 236 / n; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y - 22); g.moveTo(0, y); g.lineTo(-w, y - 22); g.stroke(); }
  };
  const outline = (wf, teeth) => { // wf(u) = nửa bề rộng tại vị trí u (0 gốc → 1 ngọn)
    const N = 60; g.beginPath(); g.moveTo(0, 0);
    for (let i = 1; i <= N; i++) { const u = i / N; g.lineTo(wf(u) * (teeth && i % 2 ? 1.08 : 1), -u * 240); }
    for (let i = N; i >= 0; i--) { const u = i / N; g.lineTo(-wf(u) * (teeth && i % 2 ? 1.08 : 1), -u * 240); }
    g.closePath(); fill();
  };
  if (type === 'oval') { outline(u => 52 * Math.pow(Math.sin(Math.PI * u), .8)); vein(8, 34); }
  else if (type === 'serrate') { outline(u => 54 * Math.pow(Math.sin(Math.PI * Math.pow(u, .85)), .9), true); vein(9, 36); }
  else if (type === 'lance') { outline(u => 60 * Math.pow(Math.sin(Math.PI * u), .7)); vein(2, 10); }
  else if (type === 'obovate') { outline(u => 60 * Math.pow(Math.sin(Math.PI * Math.pow(u, .55)), .9)); vein(9, 40); }
  else if (type === 'oak') { outline(u => 56 * Math.pow(Math.sin(Math.PI * u), .7) * (.62 + .38 * Math.abs(Math.sin(u * Math.PI * 4.5)))); vein(5, 40); }
  else if (type === 'maple') {
    g.beginPath(); const L = [[0, 236], [1.05, 200], [2.1, 150]];
    g.moveTo(0, 0);
    for (const s of [1, -1]) { }
    const pts = []; for (let k = -2; k <= 2; k++) { const a = k * .62, r = [140, 205, 236, 205, 140][k + 2]; pts.push([Math.sin(a) * r, -Math.cos(a) * r - 20, a]); }
    g.moveTo(0, -6); pts.forEach(([x, y, a], i) => { const m = (i ? pts[i - 1] : [0, -6]); g.lineTo(Math.sin(a - .3) * 70, -Math.cos(a - .3) * 70 - 20); g.lineTo(x, y); g.lineTo(Math.sin(a + .3) * 70, -Math.cos(a + .3) * 70 - 20); });
    g.lineTo(0, -6); g.closePath(); fill();
    g.strokeStyle = 'rgba(80,40,20,.35)'; g.lineWidth = 2; pts.forEach(([x, y]) => { g.beginPath(); g.moveTo(0, -20); g.lineTo(x * .9, y * .9); g.stroke(); });
  }
  else if (type === 'fan') {
    g.beginPath(); g.moveTo(-3, 0); g.lineTo(-3, -90); g.quadraticCurveTo(-62, -150, -60, -232); g.quadraticCurveTo(-28, -250, -4, -226); g.lineTo(0, -205);
    g.lineTo(4, -226); g.quadraticCurveTo(28, -250, 60, -232); g.quadraticCurveTo(62, -150, 3, -90); g.lineTo(3, 0); g.closePath(); fill();
    g.strokeStyle = 'rgba(90,80,30,.25)'; g.lineWidth = 1; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(0, -90); g.lineTo(i * 9, -230); g.stroke(); }
  }
  else if (type === 'pinnate') {
    g.strokeStyle = '#d0d0d0'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -240); g.stroke();
    for (let i = 0; i < 22; i++) { const y = -20 - i * 10; for (const s of [1, -1]) { g.save(); g.translate(0, y); g.rotate(s * (1.1 - i * .012)); g.beginPath(); g.ellipse(0, -16 * (1 - i / 40), 5, 17 * (1 - i / 40), 0, 0, 7); g.restore(); fill(); } }
  }
  else if (type === 'needle') {
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const a = (R() - .5) * .9, L = 170 + R() * 70; g.strokeStyle = `rgb(${215 + R() * 40 | 0},${215 + R() * 40 | 0},${215 + R() * 40 | 0})`; g.lineWidth = 2.5 + R() * 1.5;
      g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(Math.sin(a) * L * .4, -L * .5, Math.sin(a) * L, -Math.cos(a) * L); g.stroke(); }
  }
  const t = sRGB(new THREE.CanvasTexture(c)); t.userData = {normal: normalFrom(c, 2.2)}; return leafCache[type] = t;
}
const leafGeoCache = {};
function leafGeo(type) {
  if (leafGeoCache[type]) return leafGeoCache[type];
  const mk = () => { const g = new THREE.PlaneGeometry(1, 1, 1, 4); g.translate(0, .5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -y * y * .18 + Math.abs(p.getX(i)) * .12); } g.computeVertexNormals(); return g; };
  let geo = mk();
  if (type === 'needle') { // hai mặt chéo nhau cho chùm kim có khối
    const acc = {p: [], n: [], u: []}, a = mk(), b = mk(); b.rotateY(Math.PI / 2);
    for (const x of [a, b]) { const nx = x.toNonIndexed(); acc.p.push(...nx.attributes.position.array); acc.n.push(...nx.attributes.normal.array); acc.u.push(...nx.attributes.uv.array); }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(acc.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.u, 2));
  }
  return leafGeoCache[type] = geo;
}
function mergeUV(parts) {
  const acc = {p: [], n: [], u: []};
  for (const [geo, m] of parts) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m); acc.p.push(...g.attributes.position.array); acc.n.push(...g.attributes.normal.array); acc.u.push(...g.attributes.uv.array); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(acc.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(acc.u, 2));
  return g;
}
// Cụm lá (kiểu "leaf cluster" của SpeedTree): mỗi instance là một cành con mang nhiều lá → tán dày, tự nhiên, ít draw call
const clusterCache = {};
function clusterGeo(sp) {
  if (clusterCache[sp.id]) return clusterCache[sp.id];
  const M = () => new THREE.Matrix4(), R = rng(hashStr('cl' + sp.id)), single = leafGeo(sp.leaf), parts = [];
  const S = (x, y) => M().makeScale(x, y, x);
  const put = (pos, az, tilt, sc) => parts.push([single, M().makeTranslation(0, pos, 0).multiply(M().makeRotationY(az)).multiply(M().makeRotationX(tilt)).multiply(M().makeScale(sp.lw * sc, sc, sc))]);
  if (sp.leaf === 'needle') for (let k = 0; k < 6; k++) put(k * .12, k * 2.4, k === 5 ? .1 : .6 + R() * .3, .9 - k * .05);
  else if (sp.leaf === 'lance') for (let k = 0; k < 11; k++) put(k * .22, k * 2.4, .35 + R() * .2, 1 - k * .03);
  else if (sp.leaf === 'pinnate') for (let k = 0; k < 3; k++) put(0, k * 2.1, .5 + k * .15, 1 - k * .1);
  else if (sp.leaf === 'fan') for (let k = 0; k < 6; k++) put(0, k * 1.05 + R() * .3, .5 + R() * .4, .8 + R() * .3);
  else { for (let k = 0; k < 6; k++) put(k * .16, k * 2.4 + R() * .3, .85 + R() * .3, 1 - k * .06); put(1, 0, .15, .8); }
  return clusterCache[sp.id] = mergeUV(parts);
}
const leafMats = {};
const leafMat = type => { if (!leafMats[type]) { const t = leafTex(type); leafMats[type] = windMat({map: t, normalMap: t.userData.normal, normalScale: new THREE.Vector2(.8, .8), alphaTest: .45, side: THREE.DoubleSide, roughness: .58}, 1, true); leafMats[type].alphaToCoverage = true; } return leafMats[type]; };
const depthMats = {};
const leafDepth = type => depthMats[type] || (depthMats[type] = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: leafTex(type), alphaTest: .45}));
const barkMats = {};
const barkMat = (kind, col) => { const k = kind + col; if (!barkMats[k]) { const t = barkTex(kind, col); barkMats[k] = windMat({map: t, normalMap: t.userData.normal, normalScale: new THREE.Vector2(1.2, 1.2), vertexColors: true, roughness: .92}, 0); } return barkMats[k]; };
const mats = {
  petal: windMat({side: THREE.DoubleSide, roughness: .55, emissive: 0x221016, emissiveIntensity: .18}, .6),
  center: windMat({color: 0xffd96a, roughness: .6}, .6),
  fruit: windMat({roughness: .4}, .2),
  glow: windMat({roughness: .3, emissive: 0xffffff, emissiveIntensity: .55}, .4),
  grass: windMat({side: THREE.DoubleSide, roughness: .9}, 1.4),
};

function mergeInto(acc, geo, m) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m);
  acc.p.push(...g.attributes.position.array); acc.n.push(...g.attributes.normal.array); g.dispose();
}
const flowerCache = {};
function flowerGeo(petals, open) {
  const key = petals + '|' + open.toFixed(2); if (flowerCache[key]) return flowerCache[key];
  const acc = {p: [], n: []}, s = new THREE.Shape(), w = .42;
  s.moveTo(0, 0); s.bezierCurveTo(w, .25, w * .95, .85, .08, 1); s.lineTo(-.08, 1); s.bezierCurveTo(-w * .95, .85, -w, .25, 0, 0);
  const pg = new THREE.ShapeGeometry(s, 5), p = pg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -y * y * .25 + x * x * .4); }
  pg.computeVertexNormals();
  const tilt = lerp(1.35, 0.2, open);
  for (let i = 0; i < petals; i++) mergeInto(acc, pg, new THREE.Matrix4().makeRotationY((i / petals) * Math.PI * 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - tilt)));
  pg.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(acc.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.n, 3));
  return flowerCache[key] = g;
}
let FRUITGEO = null;
function fruitGeo(kind) {
  FRUITGEO = FRUITGEO || {};
  if (FRUITGEO[kind]) return FRUITGEO[kind];
  const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 12);
  const g = {berry: () => new THREE.SphereGeometry(.5, 10, 8), cone: () => lathe([[0, 0], [.35, -.2], [.42, -.6], [.3, -1], [.12, -1.25], [0, -1.3]]),
    acorn: () => lathe([[0, 0], [.45, -.05], [.45, -.25], [.38, -.3], [.4, -.6], [.25, -.85], [0, -.95]]),
    pod: () => { const c = new THREE.CylinderGeometry(.12, .08, 3, 6); c.translate(0, -1.5, 0); return c; },
    catkin: () => { const c = new THREE.CylinderGeometry(.18, .12, 1.4, 6); c.translate(0, -.7, 0); return c; },
    samara: () => { const c = new THREE.PlaneGeometry(.5, 1.1); c.translate(.2, -.55, 0); return c; }}[kind]();
  return FRUITGEO[kind] = g;
}

// Space colonization (Runions và cộng sự, 2007): rải điểm hút trong dáng tán của loài, cành mọc về phía chúng → cành tự lấp đầy tán, phân nhánh tự nhiên.
// Hình dáng cơ bản được tính một lần theo bộ gen rồi lưu lại; cảm xúc chỉ uốn nắn sau đó, nên cây vẫn luôn là chính nó.
const SC = {
  oak: {cy: .6, rx: .58, ry: .4, n: 700}, cherry: {cy: .64, rx: .52, ry: .34, n: 600, vase: 1.2}, mai: {cy: .56, rx: .52, ry: .4, n: 520},
  flame: {cy: .74, rx: .8, ry: .22, n: 700, vase: 2}, maple: {cy: .6, rx: .46, ry: .42, n: 650}, crape: {cy: .64, rx: .4, ry: .38, n: 560, vase: 1.4},
  banyan: {cy: .62, rx: .75, ry: .3, n: 700},
};
// Loài dựng từ loài gốc dùng lại dáng tán của loài gốc (có thể chỉnh qua scMod)
for (const sp of SPECIES) if (sp.sc) SC[sp.id] = sp.sc; else if (!SC[sp.id] && sp.scFrom && SC[sp.scFrom]) SC[sp.id] = {...SC[sp.scFrom], ...(sp.scMod || {})};
const scCache = {};
function scBase(G) {
  const sp = SPECIES[G.sp], key = G.seed + '|' + sp.id;
  if (scCache[key]) return scCache[key];
  const E = SC[sp.id], H = G.height, R = rng(hashStr(key + '|sc')), y0 = H * sp.tf, D = H * .032, di = H * .32, dk = D * 2.2;
  const cy = H * E.cy, rx = H * E.rx * (G.angle / sp.ang) ** .5, ry = H * E.ry;
  // Điểm hút trong đường bao dáng tán của loài (u: 0 đáy tán → 1 đỉnh tán, rho: khoảng cách tới trục / bán kính tán)
  const sh = E.shape || 'ell', yMin = E.yMin != null ? H * E.yMin : y0 * .9, blobs = [];
  if (sh === 'clumps') for (let i = 0, k = E.k || 6; i < k; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * .62; blobs.push([Math.cos(a) * d * rx, cy + (R() * 1.6 - .7) * ry * .62, Math.sin(a) * d * rx, (E.br || .42) * (.7 + R() * .6)]); }
  const inside = (x, y, z) => {
    const rho = Math.hypot(x, z) / rx, u = (y - (cy - ry)) / (2 * ry);
    if (u < 0 || u > 1 || rho > 1) return false;
    if (sh === 'dome') return rho * rho + u * u <= 1;                       // vòm: rộng nhất ở đáy tán (si, xà cừ, bồ đề)
    if (sh === 'umbrella') { const top = 1 - .38 * rho * rho; return u <= top && u >= top - (E.th || .45); } // ô dù: một lớp tán cong (phượng, me)
    if (sh === 'cone') return rho <= Math.pow(1 - u, E.cp || 1);            // chóp
    if (sh === 'egg') return rho <= Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * (.62 + .5 * u); // trứng ngược: rộng phía trên
    if (sh === 'clumps') return blobs.some(([bx, by, bz, br]) => ((x - bx) ** 2 + (z - bz) ** 2) / (rx * rx) + ((y - by) / ry) ** 2 <= br * br); // nhiều cụm mây
    const e = rho * rho + (2 * u - 1) ** 2 <= 1;
    if (sh === 'tiers') return e && (u * (E.nt || 4) + .25) % 1 < (E.fill || .5); // các tầng lá ngang
    return e;
  };
  const A = [];
  for (let tries = 0; A.length < E.n && tries < E.n * 60; tries++) {
    const x = (R() * 2 - 1) * rx, y = cy + (R() * 2 - 1) * ry, z = (R() * 2 - 1) * rx;
    if (!inside(x, y, z)) continue;
    if (E.vase && Math.hypot(x, z) > rx * clamp((y - (cy - ry)) / (2 * ry) * E.vase + .15)) continue;
    if (y < yMin) continue;
    A.push({p: new THREE.Vector3(x, y, z), best: null, d: Infinity});
  }
  const nodes = [{p: new THREE.Vector3(0, -.05, 0), parent: -1}];
  const lean = new THREE.Vector3(G.lean, 1, G.lean * .5).normalize();
  const update = from => { for (const a of A) for (let i = from; i < nodes.length; i++) { const d = a.p.distanceTo(nodes[i].p); if (d < a.d) { a.d = d; a.best = i; } } };
  // Thân: mọc thẳng (hơi nghiêng) tới khi chạm vùng tán; loài nhiều thân (mai, sơn trà, ô liu) tách thân ngay từ gốc
  const stems = E.stems || 1;
  for (let s = 0; s < stems; s++) {
    const a = G.az0 + s * 6.283 / stems + R() * .6, tilt = stems > 1 ? (E.splay || .35) * (.7 + R() * .6) : 0;
    const sd = lean.clone().add(new THREE.Vector3(Math.cos(a) * tilt, 0, Math.sin(a) * tilt)).normalize(), top = y0 * (s ? .7 + R() * .3 : 1);
    let pi = 0;
    while (nodes[pi].p.y < top) {
      const dir = sd.clone().add(new THREE.Vector3((R() - .5) * G.curl * .3, 0, (R() - .5) * G.curl * .3)).normalize();
      nodes.push({p: nodes[pi].p.clone().addScaledVector(dir, D), parent: pi}); pi = nodes.length - 1;
    }
  }
  update(0);
  const trop = new THREE.Vector3(0, E.trop != null ? E.trop : (sp.trop[2] || 0) * .4 + .1, 0);
  for (let it = 0; it < 220 && A.length; it++) {
    const infl = new Map();
    for (const a of A) if (a.d < di) { const n = nodes[a.best], v = a.p.clone().sub(n.p).normalize(); const cur = infl.get(a.best); if (cur) cur.add(v); else infl.set(a.best, v); }
    if (!infl.size) { const last = nodes[nodes.length - 1]; nodes.push({p: last.p.clone().add(new THREE.Vector3(0, D, 0)), parent: nodes.length - 1}); update(nodes.length - 1); continue; }
    const from = nodes.length;
    for (const [i, v] of [...infl.entries()].sort((a, b) => a[0] - b[0])) {
      const dir = v.normalize().add(trop).add(new THREE.Vector3((R() - .5) * G.curl, (R() - .5) * G.curl * .4, (R() - .5) * G.curl)).normalize();
      const p = nodes[i].p.clone().addScaledVector(dir, D);
      if (nodes.some((n, k) => k >= from && n.p.distanceToSquared(p) < D * D * .05)) continue;
      nodes.push({p, parent: i});
    }
    if (nodes.length === from) break;
    update(from);
    for (let k = A.length - 1; k >= 0; k--) if (A[k].d < dk) A.splice(k, 1);
    if (nodes.length > 1400) break;
  }
  // Bán kính theo mô hình ống (r^2.4 cha = tổng r^2.4 con)
  const kids = nodes.map(() => []); nodes.forEach((n, i) => { if (n.parent >= 0) kids[n.parent].push(i); });
  const r = new Array(nodes.length).fill(0), size = new Array(nodes.length).fill(1), dist = new Array(nodes.length).fill(0);
  for (let i = 1; i < nodes.length; i++) dist[i] = dist[nodes[i].parent] + nodes[i].p.distanceTo(nodes[nodes[i].parent].p);
  for (let i = nodes.length - 1; i >= 0; i--) { r[i] = kids[i].length ? Math.pow(kids[i].reduce((s, k) => s + r[k] ** 2.4, 0), 1 / 2.4) : 1; size[i] += kids[i].reduce((s, k) => s + size[k], 0); }
  const rs = G.radius / r[0], maxDist = Math.max(...dist);
  // Gom nút thành chuỗi cành: nhánh có cây con lớn nhất là thân tiếp nối
  const chains = [];
  function chain(start, prev, path) {
    const ids = prev >= 0 ? [prev, start] : [start]; let cur = start, j = 0;
    const me = {path, ids, sub: []}; chains.push(me);
    while (kids[cur].length) {
      const ks = kids[cur].slice().sort((a, b) => size[b] - size[a]);
      ks.slice(1).forEach(k => me.sub.push([k, cur]));
      cur = ks[0]; ids.push(cur);
    }
    me.sub.forEach(([k, c]) => chain(k, c, path + '.' + (j++)));
    return me;
  }
  chain(0, -1, '0');
  const ord = c => c.ord != null ? c.ord : (c.ord = c.sub.length ? 1 + Math.max(...chains.filter(x => x.path.startsWith(c.path + '.') && x.path.split('.').length === c.path.split('.').length + 1).map(ord)) : 0);
  chains.forEach(ord);
  return scCache[key] = {nodes, r: r.map(x => Math.max(.004, x * rs)), dist, maxDist, chains, y0, H};
}
function scSkeleton(G, evo) {
  const b = scBase(G), out = [];
  // Uốn theo cảm xúc sau khi mọc: tán xòe/khép, cành vươn/rủ
  const P = b.nodes.map(n => {
    const p = n.p.clone(); if (p.y <= b.y0) return p;
    const hf = clamp((p.y - b.y0) / (b.H - b.y0) + .3), hd = Math.hypot(p.x, p.z);
    p.x *= 1 + (evo.spread - 1) * hf; p.z *= 1 + (evo.spread - 1) * hf;
    p.y += (evo.droop * .32 + evo.lift * .18) * Math.pow(hd, 1.4);
    return p;
  });
  for (const c of b.chains) {
    const depth = c.path === '0' ? 0 : Math.max(1, G.depth - c.ord);
    const pts = c.ids.map(i => P[i]), rad = c.ids.map(i => b.r[i]);
    if (depth === 0) rad.forEach((_, i) => rad[i] *= 1 + .7 * Math.exp(-i * .6));
    const d0 = b.dist[c.ids[0]] / b.maxDist, d1 = b.dist[c.ids[c.ids.length - 1]] / b.maxDist;
    let len = 0; for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
    if (pts.length < 2) continue;
    out.push({path: c.path, depth, pts, rad, birth: d0 * .78, span: Math.max(.01, (d1 - d0) * .78), len, tip: !c.sub.length, extra: false});
  }
  return out;
}
// Khung xương: mỗi cành có RNG riêng theo đường dẫn → cảm xúc/ngày chỉ nắn tham số liên tục, cây vẫn là chính nó.
const SPANS = [.26, .2, .16, .13, .11, .1, .09];
function skeleton(G, evo, extraTier) {
  const sp = SPECIES[G.sp], out = [], maxD = G.depth + (extraTier ? 1 : 0), up = new THREE.Vector3(0, 1, 0);
  const tree = sp.arch !== 'dec';
  function grow(path, depth, origin, dir, len, r0, birth, extra) {
    const R = rng(hashStr(G.seed + '|' + path)), n = depth === 0 ? 14 : depth === 1 ? 9 : 6, span = SPANS[depth] * .85;
    const pts = [origin.clone()], d = dir.clone(), curl = G.curl * (1 + evo.curl) * (depth === 0 ? (tree ? .25 : .55) : 1);
    let trop = (sp.trop[Math.min(depth, sp.trop.length - 1)] || 0) + evo.lift; if (depth >= 1) trop += evo.droop * (depth / maxD) * 1.8;
    for (let i = 1; i <= n; i++) {
      const t = i / n, a = R() - .5, b = R() - .5, c = R() - .5;
      d.x += a * curl; d.z += b * curl; d.y += c * curl * .3;
      if (depth === 0) { d.y += tree ? .6 : .3; if (i < 4) { d.x += G.lean; } }
      else {
        d.y += trop * .3;
        if (depth === 1 && sp.horiz) d.y -= d.y * sp.horiz * .3;
        if (sp.upturn && depth >= 1 && t > .55) d.y += .14;
      }
      d.normalize(); pts.push(pts[i - 1].clone().addScaledVector(d, len / n));
    }
    const rad = pts.map((_, i) => { const t = i / n; let r = r0 * (1 - (depth === 0 && tree ? .88 : .65) * t); if (depth === 0) r *= 1 + .7 * Math.exp(-i * 1.1) + (sp.swell || 0) * Math.sin(Math.PI * Math.min(1, t * 1.05)); return r; });
    out.push({path, depth, pts, rad, birth, span, len, tip: depth === maxD, extra});
    if (depth >= maxD) return;
    const kids = [];
    if (depth === 0 && tree) {
      const W = sp.whorls;
      for (let w = 0; w < W; w++) for (let j = 0; j < sp.perW; j++) {
        const r1 = R(), r2 = R(), r3 = R();
        const t = lerp(G.firstBranch, .94, (w + r1 * .3) / (W - 1)), u = (t - G.firstBranch) / (1 - G.firstBranch);
        const L = G.height * sp.latLen * (sp.arch === 'exc' ? 1 - u * .82 : 1 - u * .45) * (.85 + r2 * .3);
        kids.push([t, w * 1.3 + j * Math.PI * 2 / sp.perW + r3 * .5 + G.az0, G.angle * (sp.arch === 'exc' ? 1 - u * .25 : 1), L, .42]);
      }
    } else if (depth === 0) {
      for (let j = 0; j < sp.lead; j++) { const r1 = R(), r2 = R(), r3 = R(); kids.push([.9 + r1 * .1, j * Math.PI * 2 / sp.lead + r2 * .6 + G.az0, G.angle * (.75 + r3 * .3), G.height * (1 - sp.tf) * .78 * (.85 + r1 * .3), .7]); }
      for (let j = 0; j < sp.low; j++) { const r1 = R(), r2 = R(), r3 = R(); kids.push([lerp(G.firstBranch, .85, (j + r1) / Math.max(1, sp.low)), j * 2.4 + r2 + G.az0, G.angle * (1.1 + r3 * .2), G.height * (1 - sp.tf) * .6 * (.85 + r1 * .3), .5]); }
    } else {
      for (let j = 0; j < G.branches; j++) { const r1 = R(), r2 = R(), r3 = R(), r4 = R(); kids.push([lerp(.3, 1, (j + .4 + r1 * .5) / G.branches), j * 2.39996 + r2 * .7 + depth * 1.3, G.angle2 * (.8 + .4 * r3), len * G.lenRatio * (.8 + .4 * r4) * (1 - j / G.branches * .2) * (depth + 1 === sp.depth && sp.tipLen ? sp.tipLen : 1), .68]); }
    }
    kids.forEach(([t, az, ang, L, rr], j) => {
      const fi = Math.min(n - 1, Math.floor(t * n)), ft = t * n - fi;
      const at = pts[fi].clone().lerp(pts[fi + 1], ft), tan = pts[fi + 1].clone().sub(pts[fi]).normalize();
      const perp = new THREE.Vector3().crossVectors(tan, Math.abs(tan.y) > .9 ? new THREE.Vector3(1, 0, 0) : up).normalize().applyAxisAngle(tan, az);
      const cd = tan.clone().applyAxisAngle(perp, Math.min(1.55, ang * evo.spread)).normalize();
      const cr = Math.max(.005, lerp(rad[fi], rad[fi + 1], ft) * rr);
      grow(path + '.' + j, depth + 1, at, cd, L, cr, birth + span * t * .85, extra || depth + 1 > G.depth);
    });
  }
  if (SC[sp.id]) out.push(...scSkeleton(G, evo));
  else grow('0', 0, new THREE.Vector3(0, -.05, 0), new THREE.Vector3(0, 1, 0), G.height * (tree ? .97 : sp.tf), G.radius, 0, false);
  // Rễ nổi quanh gốc
  const Rr = rng(hashStr(G.seed + '|roots'));
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + Rr() * .5, L = G.radius * (2.5 + Rr() * 2), pts = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(new THREE.Vector3(Math.cos(a) * L * t, .08 - t * .12 - t * t * .06, Math.sin(a) * L * t)); }
    out.push({path: 'r' + i, depth: 1, pts, rad: pts.map((_, k) => G.radius * .42 * (1 - k / 5.6)), birth: .05, span: .3, len: L, root: true});
  }
  // Rễ phụ cây si: buông từ cành lớn xuống đất
  if (sp.aerial) out.filter(b => b.depth === 1 && !b.root).forEach((b, i) => {
    const R = rng(hashStr(G.seed + '|air' + i));
    for (let k = 0; k < 3; k++) {
      const p0 = ptAt(b, .3 + R() * .6), pts = []; const sx = (R() - .5) * .05, sz = (R() - .5) * .05;
      for (let s = 0; s <= 8; s++) pts.push(new THREE.Vector3(p0.x + sx * s, p0.y * (1 - s / 8) - .02, p0.z + sz * s));
      out.push({path: 'a' + i + k, depth: 3, pts, rad: pts.map(() => .012 + R() * .006), birth: .55 + R() * .2, span: .25, len: p0.y, aerial: true});
    }
  });
  return out;
}
function tube(acc, br, frac, segs, base, tipCol, thick) {
  const pts = br.pts, n = pts.length - 1, upto = frac * n, k = Math.ceil(upto);
  if (k < 1) return;
  const P = []; for (let i = 0; i <= k; i++) P.push(i <= upto ? pts[i] : pts[i - 1].clone().lerp(pts[i], upto - (i - 1)));
  let nrm = new THREE.Vector3(1, 0, 0); const start = acc.p.length / 3, r0 = Math.max(.01, br.rad[0] * thick), Ur = Math.max(1, Math.round(r0 * 14));
  let cum = 0;
  for (let i = 0; i <= k; i++) {
    if (i) cum += P[i].distanceTo(P[i - 1]);
    const tan = (i < k ? P[i + 1].clone().sub(P[i]) : P[i].clone().sub(P[i - 1])).normalize();
    nrm = nrm.sub(tan.clone().multiplyScalar(nrm.dot(tan))); if (nrm.lengthSq() < 1e-6) nrm.set(0, 0, 1).cross(tan); nrm.normalize();
    const bin = new THREE.Vector3().crossVectors(tan, nrm), r = br.rad[Math.min(i, n)] * thick * (i === k && frac < 1 ? .6 : 1);
    const col = base.clone().lerp(tipCol, Math.pow(i / n, 2) * (br.depth >= 2 ? .8 : .3));
    for (let s = 0; s <= segs; s++) {
      const a = s / segs * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
      const nn = nrm.clone().multiplyScalar(dx).addScaledVector(bin, dy);
      acc.p.push(P[i].x + nn.x * r, P[i].y + nn.y * r, P[i].z + nn.z * r); acc.n.push(nn.x, nn.y, nn.z); acc.c.push(col.r, col.g, col.b);
      acc.u.push(s / segs * Ur, cum / (2 * Math.PI * r0) * Ur * .5);
    }
  }
  for (let i = 0; i < k; i++) for (let s = 0; s < segs; s++) { const a = start + i * (segs + 1) + s, b = a + segs + 1; acc.i.push(a, b, a + 1, b, b + 1, a + 1); }
}
function ptAt(br, t) { const n = br.pts.length - 1, fi = Math.min(n - 1, Math.floor(t * n)); return br.pts[fi].clone().lerp(br.pts[fi + 1], t * n - fi); }

function dotTex() {
  const [c, g] = cnv(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const DOT = dotTex();

// Mặt đất: cỏ, bóng mềm, ngọn cỏ đung đưa
const groundGroup = new THREE.Group(); scene.add(groundGroup);
const GROUND = {real: null};
// Bầu trời 3D: dải màu đỉnh trời → chân trời, sương xa cùng màu để mặt đất tan vào chân trời
const SKY = {top: {value: new THREE.Color('#8dbbe8')}, hor: {value: new THREE.Color('#f3efe2')}, bot: {value: new THREE.Color('#8a9a6a')}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 top, hor, bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, top, pow(h, 0.55)) : mix(hor, bot, pow(-h, 0.4)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}'}));
scene.add(sky); scene.fog = new THREE.Fog(0xf3efe2, 10, 48);
(function buildGround() {
  const [c, g] = cnv(256, 256), R = rng(7);
  g.fillStyle = '#5b7a3a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++) { const k = R(); g.fillStyle = k < .45 ? `rgba(58,84,36,${.35 + R() * .4})` : k < .85 ? `rgba(128,158,78,${.3 + R() * .4})` : `rgba(110,92,58,.3)`; g.fillRect(R() * 256, R() * 256, 1 + R() * 1.5, 2 + R() * 4); }
  const map = sRGB(new THREE.CanvasTexture(c)); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(36, 36);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshStandardMaterial({map, roughness: 1}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; groundGroup.add(ground);
  // Đồi xa mờ sương tạo chiều sâu
  const hillMat = new THREE.MeshStandardMaterial({color: lin('#4d6b3a'), roughness: 1});
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + R(), r = 30 + R() * 22, h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), hillMat);
    h.scale.set(10 + R() * 12, 2.5 + R() * 4, 8 + R() * 8); h.position.set(Math.cos(a) * r, -1, Math.sin(a) * r); groundGroup.add(h); }
  // Bóng tiếp xúc mềm dưới gốc (che khuất môi trường)
  const [sc, sg] = cnv(128, 128); const sgr = sg.createRadialGradient(64, 64, 2, 64, 64, 64); sgr.addColorStop(0, 'rgba(20,30,12,.6)'); sgr.addColorStop(1, 'rgba(20,30,12,0)'); sg.fillStyle = sgr; sg.fillRect(0, 0, 128, 128);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .006; groundGroup.add(sh);
  // Ngọn cỏ cong, đung đưa
  const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-.014, 0, 0, .014, 0, 0, -.008, .5, .03, .008, .5, .03, 0, 1, .1], 3));
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); blade.computeVertexNormals();
  const N = MOBILE ? 4000 : 7000, im = new THREE.InstancedMesh(blade, mats.grass, N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const r = Math.pow(R(), .7) * 7, a = R() * 6.283; e.set((R() - .5) * .4, R() * 6.283, (R() - .5) * .4); q.setFromEuler(e);
    m.compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), q, new THREE.Vector3(.9, .04 + R() * .08, .9)); im.setMatrixAt(i, m);
    im.setColorAt(i, new THREE.Color().setHSL(.2 + R() * .07, .42 + R() * .15, .26 + R() * .16));
  }
  im.receiveShadow = true; groundGroup.add(im); GROUND.real = im;
})();

/* ---------- Nét màu nước: thư viện 00GameDevs ----------
   Chất liệu "Hand-painted vegetation" (createVegetationMaterial, MIT) vẽ thân, lá, hoa bằng nét cọ.
   Hình học theo đúng định dạng của thư viện: brushData = (loại nét, hạt, sắc độ, độ đung đưa), plantRoot, leafMotion.
   Loại nét: 0 vỏ cây · 1 vệt tán · 2 ngọn cỏ · 3 cánh hoa · 4 nhụy · 5 cuống · 6 lá trên cuống · 7 chùm lá răng cưa · 8 chùm kim · 9 lá rơi · 10 kim rơi */
const GD = window.GD || null;
const paintOn = () => !!GD; // chỉ dùng nét màu nước; nét tả thực chỉ còn là dự phòng khi không tải được thư viện
const PAINT_T = {value: 0}, PAINT_TINT = {value: new THREE.Color(1, 1, 1)};
const paintCache = new Map(), libAssets = [];
// Vá chất liệu của thư viện: hướng nắng trùng mặt trời của vườn, sương xa, ánh ngày/đêm
function paintPatch(m, ownTime) {
  const L = SUN_DIR;
  m.vertexShader = m.vertexShader.replace(' void main(){', '#include <fog_pars_vertex>\n void main(){')
    .replace('gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}', 'vec4 mvPosition=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}');
  m.fragmentShader = '#include <fog_pars_fragment>\nuniform vec3 uTint;\n' + m.fragmentShader
    .replace('normalize(vec3(-.5,1.0,.6))', `normalize(vec3(${L.x.toFixed(3)},${L.y.toFixed(3)},${L.z.toFixed(3)}))`)
    .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb*=uTint;\n #include <tonemapping_fragment>')
    .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n #include <fog_fragment>');
  Object.assign(m.uniforms, THREE.UniformsUtils.clone(THREE.UniformsLib.fog));
  m.uniforms.uTint = PAINT_TINT; if (!ownTime) m.uniforms.uTime = PAINT_T;
  m.fog = true; m.needsUpdate = true; return m;
}
function paintMat(p, s, a) {
  const k = [p, s, a].map(c => typeof c === 'string' ? c : '#' + c.getHexString()).join('|');
  if (!paintCache.has(k)) paintCache.set(k, paintPatch(GD.veg(THREE, k.split('|'))));
  return paintCache.get(k);
}
function Kit() { return {P: [], N: [], UV: [], D: [], R: [], L: [], I: [], n: 0}; }
function kv(k, p, n, u, v, kind, seed, shade, w, root, leaf) {
  k.P.push(p.x, p.y, p.z); k.N.push(n.x, n.y, n.z); k.UV.push(u, v); k.D.push(kind, seed, shade, w);
  k.R.push(root ? root[0] : 0, root ? root[1] : 0); k.L.push(...(leaf || [0, 0, 0, 0])); return k.n++;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
// Một nét cọ phẳng (giống stamp của thư viện): tâm c, trục U, V
function kQuad(k, c, U, V, sx, sy, kind, seed, shade, w, n, root) {
  const i0 = k.n;
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kv(k, _a.copy(c).addScaledVector(U, x * sx).addScaledVector(V, y * sy), n, (x + 1) / 2, (y + 1) / 2, kind, seed, shade, w, root);
  k.I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
}
// Một dải (giống strip của thư viện): cỏ, cánh hoa, cuống, sợi liễu
function kStrip(k, pts, widths, side, kind, seed, shade, weights, n, root) {
  const i0 = k.n, m = pts.length;
  pts.forEach((p, j) => { for (const s of [-1, 1]) kv(k, _a.copy(p).addScaledVector(side, s * widths[j]), n, (s + 1) / 2, j / (m - 1), kind, seed, shade, weights[j], root); });
  for (let j = 0; j < m - 1; j++) { const a = i0 + j * 2; k.I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}
// Lá rơi (fallingLeaf của thư viện): bay theo gió rồi đáp xuống đất, lặp lại
function kFall(k, c, sx, sy, seed, phase, needle) {
  const i0 = k.n, leaf = [c.x, c.y, c.z, phase];
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kv(k, _a.set(c.x + x * sx, c.y + y * sy, c.z), _b.set(0, 0, 1), (x + 1) / 2, (y + 1) / 2, needle ? 10 : 9, seed, .48 + seed * .35, 0, null, leaf);
  k.I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
}
// Thân/cành: ống tròn theo khung xương, u quanh thân 0→1 để vân vỏ của thư viện chạy đúng
function kTube(k, br, frac, segs, thick, H, sway) {
  const pts = br.pts, n = pts.length - 1, upto = frac * n, kk = Math.ceil(upto); if (kk < 1) return;
  const P = []; for (let i = 0; i <= kk; i++) P.push(i <= upto ? pts[i] : pts[i - 1].clone().lerp(pts[i], upto - (i - 1)));
  let nrm = new THREE.Vector3(1, 0, 0); const i0 = k.n, nn = new THREE.Vector3();
  for (let i = 0; i <= kk; i++) {
    const tan = (i < kk ? P[i + 1].clone().sub(P[i]) : P[i].clone().sub(P[i - 1])).normalize();
    nrm.sub(tan.clone().multiplyScalar(nrm.dot(tan))); if (nrm.lengthSq() < 1e-6) nrm.set(0, 0, 1).cross(tan); nrm.normalize();
    const bin = new THREE.Vector3().crossVectors(tan, nrm), r = br.rad[Math.min(i, n)] * thick * (i === kk && frac < 1 ? .6 : 1);
    const w = Math.pow(Math.max(0, P[i].y) / H, 2) * sway;
    for (let s = 0; s <= segs; s++) {
      const a = s / segs * Math.PI * 2; nn.copy(nrm).multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
      kv(k, _b.copy(P[i]).addScaledVector(nn, r), nn, s / segs, i / Math.max(1, n), 0, 0, .5, w, null);
    }
  }
  for (let i = 0; i < kk; i++) for (let s = 0; s < segs; s++) { const a = i0 + i * (segs + 1) + s, b = a + segs + 1; k.I.push(a, b, a + 1, b, b + 1, a + 1); }
}
function kMesh(k, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(k.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(k.UV, 2)); g.setAttribute('brushData', new THREE.Float32BufferAttribute(k.D, 4));
  g.setAttribute('plantRoot', new THREE.Float32BufferAttribute(k.R, 2)); g.setAttribute('leafMotion', new THREE.Float32BufferAttribute(k.L, 4));
  g.setIndex(k.I); g.computeBoundingBox(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true; return m;
}
// Một bông hoa nét cọ: cánh (3) quanh trục V, nhụy (4) ở giữa
function kFlower(k, c, V, s, petals, open, seed, w) {
  const U = new THREE.Vector3().crossVectors(V, Math.abs(V.y) > .9 ? new THREE.Vector3(1, 0, 0) : Y).normalize(), W = new THREE.Vector3().crossVectors(V, U);
  const rad = new THREE.Vector3(), tip = new THREE.Vector3(), base = new THREE.Vector3(), side = new THREE.Vector3(), mid = new THREE.Vector3(), spread = .25 + .75 * open;
  for (let j = 0; j < petals; j++) {
    const a = j / petals * Math.PI * 2 + seed * 6; rad.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a));
    base.copy(c).addScaledVector(rad, s * .08); tip.copy(c).addScaledVector(rad, s * spread).addScaledVector(V, s * (1 - spread) * .9 + s * .12);
    mid.copy(base).lerp(tip, .5).addScaledVector(V, s * .08); side.crossVectors(rad, V).normalize();
    kStrip(k, [base.clone(), mid.clone(), tip.clone()], [s * .16, s * .3, s * .22], side, 3, seed, .55 + .3 * ((j * .37 + seed) % 1), [w, w, w], V);
  }
  kQuad(k, _b.copy(c).addScaledVector(V, s * .1), U, W, s * .22, s * .22, 4, seed, .65, w, V);
}

let treeGroup = null, blossoms = [];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
let previewSp = null, fitBox = [3, 1.5];
// Đặt máy quay vừa khít cây theo cả chiều cao lẫn chiều ngang màn hình (dọc trên điện thoại cũng không bị cắt)
function fitCam() {
  if (zoomed) return;
  const t = Math.tan(camera.fov * Math.PI / 360), [h, w] = fitBox;
  rad = clamp(Math.max(h * .62 / t, w * 1.12 / (t * camera.aspect)) + w * .6, 3.5, 30);
}

function buildTree(at) {
  const st = stats(at), d = st.day, cl = climate(S.checkins, at);
  const G = previewSp != null ? makeGenome(S.plant, previewSp) : S.genome, sp = SPECIES[G.sp];
  const PAINT = paintOn(); setGroundStyle(PAINT);
  if (sp.lib && GD) return buildLibTree(at, st, d, cl, G, sp);
  const isSC = !!SC[sp.id];
  const g = clamp(st.growth / 100, .02, 1), mature = d > 30 ? 1 + Math.min(1, (d - 30) / 150) * .3 : 1;
  // Lời tâm sự về sau tiếp tục nắn cây: càng kể nhiều tán càng dày; câu hỏi làm cành uốn thêm
  const told = S.checkins.filter(c => c.ts <= at && c.tf), words = told.reduce((s, c) => s + c.tf.words, 0), ques = told.reduce((s, c) => s + c.tf.ques, 0) / Math.max(1, told.length);
  const evo = {spread: 1 + .3 * cl.a, curl: .5 * Math.abs(cl.a) + clamp(ques) * .3, lift: Math.max(0, cl.v) * .3, droop: Math.min(0, cl.v) * 1.3, leaf: 1 + Math.min(.45, words / 1500)};
  const voices = S.checkins.filter(c => c.voice && c.ts <= at).slice(-6);
  if (voices.length) evo.spread *= .94 + voices.reduce((s, c) => s + c.voice.energy, 0) / voices.length * .12;
  const sk = skeleton(G, evo, d >= 60);
  newTreeGroup();
  const size = (.28 + .72 * g) * mature;
  treeGroup.scale.setScalar(size);
  const vis = br => br.extra ? clamp((d - 60) / 12) : br.aerial ? clamp((g - br.birth) / br.span) * clamp((d - 18) / 6) : clamp((g - br.birth) / br.span);
  // Thân, cành, rễ
  const thickOf = br => (isSC ? .28 + .72 * Math.pow(g, 1.4) : .45 + .55 * g) * (br.depth === 0 || br.root ? mature : 1);
  const segsOf = br => br.depth === 0 ? 14 : br.depth === 1 ? 9 : br.depth === 2 ? 6 : 4;
  // Nét màu nước: thân + lá chung một nét cọ (một lần vẽ); bảng màu lá đổi theo cảm xúc
  const Hs = G.height * 1.1, swayW = .9 * G.sway * (1 + .5 * Math.max(0, cl.a)), wAt = p => Math.pow(Math.max(0, p.y) / Hs, 2) * swayW;
  const kMain = PAINT ? Kit() : null, kAcc = PAINT ? Kit() : null;
  let bb;
  if (PAINT) {
    for (const br of sk) { const f = br.root ? clamp(g * 3) : vis(br); if (f > 0) kTube(kMain, br, f, segsOf(br), thickOf(br), Hs, br.root ? 0 : swayW); }
    bb = new THREE.Box3(); for (let i = 0; i < kMain.P.length; i += 3) bb.expandByPoint(_a.set(kMain.P[i], kMain.P[i + 1], kMain.P[i + 2]));
  } else {
    const acc = {p: [], n: [], c: [], u: [], i: []}, white = new THREE.Color(1, 1, 1), young = new THREE.Color(.72, .9, .55);
    for (const br of sk) {
      const f = br.root ? clamp(g * 3) : vis(br); if (f <= 0) continue;
      tube(acc, br, f, segsOf(br), white, sp.bark === 'birch' && br.depth < 2 ? white : young, thickOf(br));
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(acc.p, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(acc.n, 3));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(acc.c, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(acc.u, 2)); bg.setIndex(acc.i);
    const bm = new THREE.Mesh(bg, barkMat(sp.bark, sp.bcol)); bm.castShadow = bm.receiveShadow = true; treeGroup.add(bm);
    bg.computeBoundingBox(); bb = bg.boundingBox;
  }
  const bh = Math.max(.3, bb.max.y), bw = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * .5;
  // Lá
  const leaves = [], accent = cl.top && cl.dist[cl.top] > .2 ? EMO[cl.top] : null, maxD = G.depth + (d >= 60 ? 1 : 0);
  const leafMin = sp.leaf === 'needle' ? 1 : Math.max(1, maxD - (isSC ? 2 : 1));
  const young2 = 1 - clamp((g - .3) / .15);
  for (const br of sk) {
    if (br.root || br.aerial) continue;
    // Cây space colonization: cành lớn vừa mọc vẫn mang lá non, lá rụng dần khi cành con phủ kín
    const scFade = isSC && br.depth < leafMin ? clamp(1 - (g - (br.birth + br.span)) / .3) : 0;
    if (br.depth === 0 && !isSC ? g > .45 : br.depth < leafMin && young2 <= 0 && scFade <= 0) continue;
    const sc0 = isSC && br.depth === 0 && g >= .12;
    const f = vis(br); if (f <= 0) continue;
    const R = rng(hashStr(G.seed + '|leaf|' + br.path));
    const dens = br.depth === 0 && !sc0 ? (g < .12 ? 2 : 6) : sc0 ? G.leafDensity * (br.len / .5) * .3 : G.leafDensity * evo.leaf * (br.len / .5) * (br.depth >= leafMin ? (br.tip ? 1 : .55) : .4);
    const cnt = Math.min(40, Math.round(dens * (g < .12 ? 1 : isSC ? 1.5 * (1 + 2.2 * (1 - g)) : .42)));
    for (let i = 0; i < cnt; i++) {
      const r0 = R(), r1 = R(), r2 = R(), r3 = R(), r4 = R(), r5 = R(), r6 = R(), r7 = R(), r8 = R();
      const t = br.depth === 0 && !sc0 ? (g < .12 ? f * .999 : f * (.55 + .45 * (i + r0) / cnt)) : .12 + .88 * ((i + r0) / cnt);
      if (t > f) continue;
      let grow = br.depth === 0 && !sc0 ? (g < .12 ? 1 : young2) : clamp((g - (br.birth + br.span * t) - .02) / .1) * (br.extra ? clamp((d - 62) / 8) : 1);
      if ((br.depth > 0 || sc0) && br.depth < leafMin) grow *= Math.max(young2, scFade);
      if (sc0 && g > .45 && ptAt(br, t).y < G.height * SPECIES[G.sp].tf * 1.05) continue;
      if (grow <= .02) continue;
      const pos = ptAt(br, t), n = br.pts.length - 1, fi = Math.min(n - 1, Math.floor(t * n));
      const tan = br.pts[fi + 1].clone().sub(br.pts[fi]).normalize();
      const side = new THREE.Vector3(r1 - .5, (r2 - .5) * .6, r3 - .5).normalize();
      const dir = br.depth === 0 && !sc0 && g < .12 ? new THREE.Vector3(i ? 1 : -1, .6, 0).normalize()
        : sp.id === 'willow' ? tan.clone().multiplyScalar(.9).add(side.multiplyScalar(.25)).normalize()
        : tan.clone().multiplyScalar(.45).add(side).add(new THREE.Vector3(0, .35 + evo.droop * .4, 0)).normalize();
      _q.setFromUnitVectors(Y, dir); _q.multiply(new THREE.Quaternion().setFromAxisAngle(Y, r4 * Math.PI * 2));
      const sc = G.leafSize * (.75 + .5 * r5) * grow * (br.depth === 0 ? 1.4 : 1) / Math.max(.55, size);
      _s.set(sc * sp.lw * (sp.leaf === 'needle' ? 1 : 1), sc, sc); _m.compose(pos, _q, _s);
      let col = new THREE.Color(sp.lcol[Math.floor(r6 * 3)]).offsetHSL(G.hue + (r7 - .5) * .03, 0, (r8 - .5) * .08);
      if (cl.v > 0) col.lerp(new THREE.Color('#c9d86a'), cl.v * .18); else col.lerp(new THREE.Color('#86aebf'), -cl.v * .3);
      let isAcc = false; if (accent && r2 < cl.dist[cl.top] * .06) { col = new THREE.Color(accent.leaf); isAcc = true; }
      leaves.push([_m.clone(), col, isAcc]);
    }
  }
  const lp = leaves.map(([m]) => new THREE.Vector3().setFromMatrixPosition(m));
  const cc = lp.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, lp.length)), cr = new THREE.Vector3(.3, .3, .3);
  lp.forEach(p => { cr.x = Math.max(cr.x, Math.abs(p.x - cc.x)); cr.y = Math.max(cr.y, Math.abs(p.y - cc.y)); cr.z = Math.max(cr.z, Math.abs(p.z - cc.z)); });
  cr.multiplyScalar(.85); CROWN.uCrown.value.copy(cc); CROWN.uCrownR.value.copy(cr);
  const _p = new THREE.Vector3(), _sv = new THREE.Vector3(), _qq = new THREE.Quaternion();
  // Bảng màu nét cọ: lá chính, vỏ, lá sáng; tươi ấm lên, trầm ánh bạc trăng (giống bản tả thực)
  const leafP = new THREE.Color(sp.lcol[1]).offsetHSL(G.hue, 0, 0), leafA = new THREE.Color(sp.lcol[2]).offsetHSL(G.hue, .04, .1).lerp(new THREE.Color('#ece27c'), .22);
  if (cl.v > 0) { leafP.lerp(new THREE.Color('#c9d86a'), cl.v * .18); leafA.lerp(new THREE.Color('#f2e27a'), cl.v * .2); }
  else { leafP.lerp(new THREE.Color('#86aebf'), -cl.v * .3); leafA.lerp(new THREE.Color('#bcd8e0'), -cl.v * .3); }
  if (PAINT && leaves.length) {
    const kind = sp.brush || (sp.leaf === 'needle' ? 8 : sp.leaf === 'fan' ? 1 : 7), wr = clamp(sp.lw * 1.3, .6, 1.1), Ux = new THREE.Vector3(1, 0, 0);
    leaves.forEach(([m, c, isAcc], i) => {
      m.decompose(_p, _qq, _sv); const sc = _sv.y, V = Y.clone().applyQuaternion(_qq), U = Ux.clone().applyQuaternion(_qq);
      const R = rng(hashStr('pl' + i)), q = lp[i].clone().sub(cc).divide(cr), ql = q.length();
      const nrm = q.clone().normalize().multiplyScalar(.6).add(new THREE.Vector3(0, .8, 0)).normalize();
      const sunL = clamp(q.clone().normalize().dot(SUN_DIR)), w = wAt(lp[i]) * 1.15, k = isAcc ? kAcc : kMain;
      const shade = clamp(.14 + .3 * clamp((q.y + 1) / 2) + .22 * sunL * clamp(ql) + .3 * R(), .04, .97);
      if (sp.leaf === 'lance' || sp.strip) { // liễu, phi lao, bạch đàn: mỗi cụm là một sợi lá rủ
        const L = sc * (sp.strip || 2.4), pts = [0, 1, 2, 3, 4].map(j => { const t = j / 4; return _p.clone().addScaledVector(V, L * t).add(new THREE.Vector3(0, -L * t * t * .4, 0)); });
        kStrip(k, pts, [sc * .04, sc * .11, sc * .1, sc * .07, sc * .02], U, 2, R(), shade, [w, w * 1.15, w * 1.3, w * 1.5, w * 1.7], nrm);
        return;
      }
      const nS = kind === 8 ? 2 : clamp(Math.round((MOBILE ? 1500 : 2100) / leaves.length), 2, 5);
      for (let j = 0; j < nS; j++) {
        const t = (j + .55) / nS, roll = R() * Math.PI * 2, Vj = V.clone().lerp(nrm, .25 + R() * .2).normalize(), Uj = U.clone().applyAxisAngle(V, roll).projectOnPlane(Vj).normalize();
        const s = sc * (kind === 8 ? .5 : .58) * (1 - j * .07), c0 = _p.clone().addScaledVector(V, sc * t * (kind === 8 ? .75 : 1.05));
        if (kind === 8) kQuad(k, c0, Uj, Vj, s * .55, s, 8, R(), shade, w, nrm);
        else if (kind === 2) for (let b = -1; b <= 1; b++) { const Ub = Uj.clone().applyAxisAngle(Vj, b * .5), Vb = Vj.clone().applyAxisAngle(Ub.clone().cross(Vj).normalize(), b * .45); kQuad(k, c0.clone().addScaledVector(Uj, b * s * .22), Ub, Vb, s * .16, s * .95, 2, R(), shade, w, nrm); } // lá kép li ti: chùm nét mảnh
        else if (kind === 3) kQuad(k, c0, Uj, Vj, s * .5 * wr, s * .82, 3, R(), shade, w, nrm); // lá đơn to bản
        else kQuad(k, c0, Uj, Vj, s * wr, s * 1.05, kind, R(), shade, w, nrm);
      }
    });
  }
  if (leaves.length && !PAINT) {
    const im = new THREE.InstancedMesh(g < .12 ? leafGeo(sp.leaf) : clusterGeo(sp), leafMat(sp.leaf), leaves.length); im.userData.keep = true;
    im.castShadow = true; im.receiveShadow = true; im.customDepthMaterial = leafDepth(sp.leaf);
    leaves.forEach(([m, c], i) => {
      // Che khuất môi trường: lá càng sâu trong lòng tán và càng thấp càng tối
      const q = lp[i].clone().sub(cc).divide(cr), ao = (.42 + .58 * clamp(q.length())) * (.82 + .18 * clamp((q.y + 1) / 2));
      const sunL = clamp(q.clone().normalize().dot(SUN_DIR)), hv = hashStr('c' + i) / 4294967296;
      const col = c.clone().offsetHSL((hv - .5) * .05, (hv - .5) * .1, 0).lerp(new THREE.Color('#e3e58c'), .16 * sunL * clamp(q.length())).multiplyScalar(ao * (.92 + .16 * sunL));
      im.setMatrixAt(i, m); im.setColorAt(i, col);
    });
    treeGroup.add(im);
  }
  // Lá rụng / cánh hoa rơi quanh gốc
  if (g > .5 && leaves.length) {
    const R = rng(hashStr(G.seed + '|fallen'));
    if (PAINT) { // lá rơi của thư viện: bay theo gió, đáp xuống cỏ rồi tan, lặp lại
      const N = MOBILE ? 36 : 60, f = clamp(G.leafSize / .18, .75, 1.3) / size;
      for (let i = 0; i < N; i++) { const p0 = lp[Math.floor(R() * lp.length)], sd = R(); kFall(kMain, p0, (.034 + sd * .016) * f, (.058 + sd * .02) * f, sd, (i + R() * .8) / N, sp.leaf === 'needle'); }
    }
    const N = PAINT ? 0 : 70, im = new THREE.InstancedMesh(leafGeo(sp.leaf), leafMat(sp.leaf), Math.max(1, N)); im.userData.keep = true; im.receiveShadow = true; im.count = N;
    for (let i = 0; i < N; i++) {
      const a = R() * 6.283, r = Math.sqrt(R()) * Math.max(cr.x, cr.z) * 1.1 + .15;
      _q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (R() - .5) * .3, 0, R() * 6.283)); const sc = G.leafSize * (.8 + R() * .4) / size;
      _s.set(sc * sp.lw, sc, sc); _m.compose(new THREE.Vector3(Math.cos(a) * r + cc.x, .012 / size, Math.sin(a) * r + cc.z), _q, _s); im.setMatrixAt(i, _m);
      im.setColorAt(i, new THREE.Color(sp.lcol[i % 3]).offsetHSL(.02 - R() * .06, -.15, -.05 + R() * .1));
    }
    if (N) treeGroup.add(im);
    if (sp.fl && d >= 22) {
      const P = 140, pm = new THREE.InstancedMesh(new THREE.CircleGeometry(.5, 5), mats.petal, P); pm.receiveShadow = true;
      for (let i = 0; i < P; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * Math.max(cr.x, cr.z) * 1.15; _q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, R() * 6)); const sc = sp.fl.s * .5 / size; _s.set(sc, sc * .7, sc);
        _m.compose(new THREE.Vector3(Math.cos(a) * r + cc.x, .015 / size, Math.sin(a) * r + cc.z), _q, _s); pm.setMatrixAt(i, _m); pm.setColorAt(i, new THREE.Color(sp.fl.c[i % 2])); }
      treeGroup.add(pm);
    }
  }
  if (PAINT) {
    const mm = kMesh(kMain, paintMat(leafP, sp.bcol, leafA)); treeGroup.add(mm);
    if (kAcc.n) treeGroup.add(kMesh(kAcc, paintMat(accent.leaf, sp.bcol, new THREE.Color(accent.leaf).offsetHSL(0, 0, .12))));
  }
  // Hoa, nụ, quả; điểm neo cố định theo bộ gen
  const byPath = Object.fromEntries(sk.map(b => [b.path, b]));
  const anchors = sk.filter(b => b.depth === G.depth && !b.root && !b.aerial && !b.extra).sort((a, b) => a.path < b.path ? -1 : 1);
  const anchorFor = br => { while (vis(br) < .999 && br.depth > 0 && br.path.includes('.')) br = byPath[br.path.slice(0, br.path.lastIndexOf('.'))]; return [br, Math.max(.05, Math.min(1, vis(br)))]; };
  const flowers = [], efl = [], fruits = [], orbs = [];
  const open = d < 14 ? 0 : d < 21 ? .08 : clamp((d - 20) / 5) * .92 + .08, fs = d < 14 ? 0 : d < 21 ? .5 : .75 + .25 * clamp((d - 20) / 5);
  const place = (br, t, sz, out, col, lift, jit = 0) => {
    const pos = ptAt(br, t); if (jit) pos.add(new THREE.Vector3(Math.sin(jit * 9.1), Math.cos(jit * 5.3), Math.sin(jit * 3.7)).multiplyScalar(.05));
    const n = br.pts.length - 1, tan = br.pts[n].clone().sub(br.pts[n - 1]).normalize();
    _q.setFromUnitVectors(Y, tan.clone().add(new THREE.Vector3(0, lift, 0)).normalize()); const s = sz / Math.max(.55, size); _s.set(s, s, s); _m.compose(pos, _q, _s); out.push([_m.clone(), col, pos.clone()]);
  };
  if (anchors.length) {
    const R = rng(hashStr(G.seed + '|flowers'));
    const order = anchors.map((a, i) => [R(), i]).sort((a, b) => a[0] - b[0]).map(x => anchors[x[1]]);
    if (sp.fl && fs > 0) order.slice(0, Math.min(order.length, Math.round(sp.fl.n / sp.fl.k))).forEach((br, i) => {
      if (vis(br) < 1) return; for (let k = 0; k < sp.fl.k; k++) place(br, 1 - k * .18, sp.fl.s * fs * (1 - k * .1), flowers, new THREE.Color(sp.fl.c[(i + k) % 2]), .9, k ? i + k : 0);
    });
    if (d >= 30 && sp.fruit) order.slice(-Math.min(order.length, 14)).forEach((br, i) => { if (vis(br) >= 1) place(br, .75, .05 * (.5 + .5 * clamp((d - 29) / 5)), fruits, new THREE.Color(sp.fcol).offsetHSL(0, 0, (i % 3) * .03), -2.2); });
    const ck = S.checkins.filter(c => c.ts <= at).slice(-80), used = {};
    ck.forEach(c => {
      if (c.memory) return;
      const idx = hashStr(c.id) % anchors.length; used[idx] = (used[idx] || 0) + 1;
      const [br, vt] = anchorFor(anchors[idx]), t = clamp(vt - (used[idx] - 1) * .14, .3, 1), col = new THREE.Color(EMO[c.emotion].c);
      if (d >= 14) place(br, t, .1 * (.7 + c.intensity * .15) * Math.max(.6, fs), efl, col, .6); else place(br, t, .035 * (1 + c.intensity * .25), orbs, col, 0);
    });
    ck.filter(c => c.memory).forEach(c => {
      const [br, vt] = anchorFor(anchors[(hashStr('m' + c.id) + 3) % anchors.length]), col = new THREE.Color(EMO[c.emotion].c);
      const tmp = []; place(br, vt, .17, tmp, col, 1);
      const m = new THREE.Mesh(flowerGeo(6, Math.max(.6, open)), windMat({color: col, emissive: col, emissiveIntensity: .35, side: THREE.DoubleSide, roughness: .5}, .6));
      m.userData.keep = true; m.applyMatrix4(tmp[0][0]); m.userData.mem = c.id; treeGroup.add(m);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({map: DOT, color: col, transparent: true, opacity: .55, depthWrite: false}));
      spr.position.copy(tmp[0][2]); spr.scale.setScalar(.4 / Math.max(.55, size)); spr.userData.mem = c.id; spr.userData.keep = true; treeGroup.add(spr); blossoms.push(m, spr);
    });
  }
  const centerCol = sp.id === 'mai' ? '#d9822b' : '#f4d46a';
  const addFlowers = (list, petals) => {
    if (!list.length) return;
    if (PAINT) { // hoa nét cọ, gom theo màu để mỗi màu một lần vẽ
      const groups = {}; list.forEach(([m, c]) => (groups[c.getHexString()] = groups[c.getHexString()] || []).push(m));
      for (const h in groups) {
        const k = Kit(); groups[h].forEach((m, i) => { m.decompose(_p, _qq, _sv); kFlower(k, _p.clone(), Y.clone().applyQuaternion(_qq), _sv.y * 1.3, petals, open, (hashStr(h + i) % 997) / 997, wAt(_p) * 1.1); });
        treeGroup.add(kMesh(k, paintMat('#' + h, '#6f8f4e', centerCol)));
      }
      return;
    }
    const im = new THREE.InstancedMesh(flowerGeo(petals, open), mats.petal, list.length), cm = new THREE.InstancedMesh(new THREE.SphereGeometry(.12, 6, 5), mats.center, list.length);
    im.userData.keep = true; list.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c); cm.setMatrixAt(i, m); }); treeGroup.add(im, cm);
  };
  addFlowers(flowers, sp.fl ? sp.fl.p : 5); addFlowers(efl, 6);
  if (orbs.length) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mats.glow, orbs.length); orbs.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c); }); treeGroup.add(im); }
  if (fruits.length) { const im = new THREE.InstancedMesh(fruitGeo(sp.fruit), mats.fruit, fruits.length); im.userData.keep = true; fruits.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c); }); treeGroup.add(im); }
  finishTree(at, cl, G, size, bh, bw, PAINT);
  return {st, cl, G};
}

function newTreeGroup() {
  if (libTree) libTree.group.removeFromParent(); // cây thư viện dùng lại, không hủy
  if (treeGroup) { scene.remove(treeGroup); treeGroup.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); }); }
  treeGroup = new THREE.Group(); scene.add(treeGroup); blossoms = [];
}
// Phần chung cho mọi loài: vòng hoa cảm xúc trên cỏ, gió, bầu trời, máy quay, bóng
function finishTree(at, cl, G, size, bh, bw, PAINT) {
  const byDay = {};
  S.checkins.filter(c => c.ts <= at).forEach(c => { const k = dayIndex(c.ts, S.plant.createdAt); const b = byDay[k] || (byDay[k] = {}); b[c.emotion] = (b[c.emotion] || 0) + c.intensity; });
  const ring = Object.keys(byDay).sort((a, b) => a - b).map(k => EMO[Object.keys(byDay[k]).sort((x, y) => byDay[k][y] - byDay[k][x])[0]].c);
  if (ring.length && PAINT) { // hoa nét cọ trên cuống mảnh, mỗi ngày một bông
    const groups = {};
    ring.forEach((c, i) => (groups[c] = groups[c] || []).push(i));
    for (const c in groups) {
      const k = Kit();
      groups[c].forEach(i => {
        const a = i * 2.39996, r = .55 + Math.sqrt(i) * .17, R = rng(i * 7919 + 3), x = Math.cos(a) * r / size, z = Math.sin(a) * r / size, h = (.07 + R() * .06) / size, root = [x * size, z * size];
        const top = new THREE.Vector3(x + (R() - .5) * .02 / size, h, z), V = new THREE.Vector3((R() - .5) * .3, 1, (R() - .5) * .3).normalize(), side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
        kStrip(k, [new THREE.Vector3(x, 0, z), new THREE.Vector3(x, h * .5, z), top], [.004 / size, .0035 / size, .003 / size], side, 5, R(), .5, [0, .15, .45], new THREE.Vector3(-side.z, .15, side.x), root);
        kFlower(k, top, V, .045 / size, 5, .95, R(), .5);
      });
      const m = kMesh(k, paintMat(c, '#5f7f45', '#f4d46a')); m.castShadow = false; treeGroup.add(m);
    }
  } else if (ring.length) {
    const im = new THREE.InstancedMesh(flowerGeo(5, .9), mats.petal, ring.length); im.userData.keep = true;
    ring.forEach((c, i) => { const a = i * 2.39996, r = .55 + Math.sqrt(i) * .17; _q.identity(); const s = .045 / size; _s.set(s, s, s); _m.compose(new THREE.Vector3(Math.cos(a) * r / size, .03 / size, Math.sin(a) * r / size), _q, _s); im.setMatrixAt(i, _m); im.setColorAt(i, new THREE.Color(c)); });
    treeGroup.add(im);
  }
  U.uH.value = G.height * size;
  baseAmp = .02 * G.sway * (1 + .5 * Math.max(0, cl.a));
  setMood(cl, at);
  target.y = bh * size * .5;
  { const ext = Math.max(bh, bw * 2) * size * .75 + 1, cam = sun.shadow.camera; cam.left = cam.bottom = -ext; cam.right = cam.top = ext; cam.near = .5; cam.far = 40; cam.updateProjectionMatrix();
    sun.target.position.set(0, bh * size * .4, 0); sun.position.copy(SUN_DIR).multiplyScalar(16).add(sun.target.position); }
  fitBox = [bh * size, bw * size]; fitCam();
}

/* ---------- Loài 13: cổ thụ màu nước (Watercolor Tree 2 của 00GameDevs) ----------
   Dáng cây do thư viện vẽ. Lời kể quyết định chiều cao và sắc lá; ngày tháng làm cây lớn và dày lá;
   cảm xúc đổi màu lá, ánh sáng loang và sức gió. Hoa ký ức, giọt cảm xúc vẫn mọc trên tán. */
let libTree = null, libH0 = 1, libW0 = 1;
function buildLibTree(at, st, d, cl, G, sp) {
  const g = clamp(st.growth / 100, .02, 1), mature = d > 30 ? 1 + Math.min(1, (d - 30) / 150) * .3 : 1;
  newTreeGroup();
  if (!libTree) {
    libTree = GD.watercolor({});
    const b = libTree.modelBounds; libH0 = Math.max(.5, b.max.y); libW0 = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .5;
    libTree.group.traverse(o => { o.userData.keep = true; if (o.isMesh) o.frustumCulled = false; });
  }
  const size = (.12 + .88 * Math.pow(g, .85)) * mature, k0 = G.height / libH0; // mầm cổ thụ bắt đầu như một cây bonsai nhỏ
  treeGroup.scale.setScalar(size); libTree.group.scale.setScalar(k0); treeGroup.add(libTree.group);
  const top = cl.top ? EMO[cl.top] : null, warm = cl.v > 0, amt = Math.abs(cl.v);
  const col = (hex, w, c) => '#' + new THREE.Color(hex).offsetHSL(G.hue, 0, 0).lerp(new THREE.Color(w ? c[0] : c[1]), amt * .35).getHexString();
  const told = S.checkins.filter(c => c.ts <= at && c.tf), words = told.reduce((s, c) => s + c.tf.words, 0);
  libTree.setOptions({
    leafDensity: clamp(.15 + .85 * g * (1 + Math.min(.3, words / 1500))),
    leafLightColor: col('#84c960', warm, ['#d8dc6a', '#a9cfc8']), leafMidColor: col('#4e9657', warm, ['#8aa848', '#5f8f93']),
    leafShadowColor: col('#264a44', warm, ['#3e4a2a', '#26404f']),
    glowColor: top ? top.c : '#c8f285', glowIntensity: .25 + .35 * clamp(.5 + cl.v * .6) * clamp(g * 1.5),
    windStrength: .45 + .6 * clamp(.5 + cl.a * .7), ribbonOpacity: d >= 7 ? .55 + .4 * clamp(.5 + cl.a * .5) : .15,
  });
  // Điểm neo trên tán (cố định theo bộ gen) cho giọt cảm xúc, hoa cảm xúc và hoa ký ức
  const H = libH0 * k0, W = libW0 * k0, Ra = rng(hashStr(G.seed + '|anchors')), anchors = [];
  for (let i = 0; i < 40; i++) { const a = Ra() * 6.283, r = Math.sqrt(Ra()) * W * .72; anchors.push(new THREE.Vector3(Math.cos(a) * r, H * (.62 + Ra() * .3) - r * .18, Math.sin(a) * r)); }
  const PAINT = paintOn(), open = d < 14 ? 0 : d < 21 ? .08 : clamp((d - 20) / 5) * .92 + .08, fs = d < 14 ? 0 : d < 21 ? .5 : .75 + .25 * clamp((d - 20) / 5);
  const ck = S.checkins.filter(c => c.ts <= at).slice(-80), efl = {}, orbs = [];
  ck.forEach(c => {
    if (c.memory) return;
    const p = anchors[hashStr(c.id) % anchors.length].clone().add(new THREE.Vector3(Math.sin(hashStr(c.id + 'x')), Math.cos(hashStr(c.id + 'y')) * .5, Math.sin(hashStr(c.id + 'z'))).multiplyScalar(.12));
    if (d >= 14) (efl[EMO[c.emotion].c] = efl[EMO[c.emotion].c] || []).push([p, .1 * (.7 + c.intensity * .15) * Math.max(.6, fs) / Math.max(.55, size)]);
    else orbs.push([p, .035 * (1 + c.intensity * .25) / Math.max(.55, size), EMO[c.emotion].c]);
  });
  for (const c in efl) {
    if (PAINT) { const k = Kit(); efl[c].forEach(([p, s], i) => kFlower(k, p, new THREE.Vector3(0, 1, 0), s * .95, 6, open, (i * .37) % 1, .3)); treeGroup.add(kMesh(k, paintMat(c, '#6f8f4e', '#f4d46a'))); }
    else { const im = new THREE.InstancedMesh(flowerGeo(6, open), mats.petal, efl[c].length); im.userData.keep = true; efl[c].forEach(([p, s], i) => { _q.identity(); _s.setScalar(s); _m.compose(p, _q, _s); im.setMatrixAt(i, _m); im.setColorAt(i, new THREE.Color(c)); }); treeGroup.add(im); }
  }
  if (orbs.length) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mats.glow, orbs.length); orbs.forEach(([p, s, c], i) => { _q.identity(); _s.setScalar(s); _m.compose(p, _q, _s); im.setMatrixAt(i, _m); im.setColorAt(i, new THREE.Color(c)); }); treeGroup.add(im); }
  ck.filter(c => c.memory).forEach(c => {
    const p = anchors[(hashStr('m' + c.id) + 3) % anchors.length], col = new THREE.Color(EMO[c.emotion].c), s = .17 / Math.max(.55, size);
    const m = new THREE.Mesh(flowerGeo(6, Math.max(.6, open)), windMat({color: col, emissive: col, emissiveIntensity: .35, side: THREE.DoubleSide, roughness: .5}, .6));
    m.userData.keep = true; m.position.copy(p); m.scale.setScalar(s); m.userData.mem = c.id; treeGroup.add(m);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({map: DOT, color: col, transparent: true, opacity: .55, depthWrite: false}));
    spr.position.copy(p); spr.scale.setScalar(.4 / Math.max(.55, size)); spr.userData.mem = c.id; spr.userData.keep = true; treeGroup.add(spr); blossoms.push(m, spr);
  });
  finishTree(at, cl, G, size, H, W, PAINT);
  return {st, cl, G};
}

/* ---------- Mặt đất nét màu nước: cỏ, khóm cỏ, khóm hoa và cây nền của 00GameDevs ---------- */
let paintGround = null, flowerClumps = [];
function setGroundStyle(PAINT) {
  if (PAINT && !paintGround && GD) buildPaintGround();
  if (GROUND.real) GROUND.real.visible = !PAINT;
  if (paintGround) paintGround.visible = PAINT;
}
function buildPaintGround() {
  paintGround = new THREE.Group(); groundGroup.add(paintGround);
  const R = rng(11);
  // Thảm cỏ theo cách dựng khóm cỏ của thư viện (grass_clump), gốc ngọn cỏ là tọa độ thật nên gió lướt thành sóng qua thảm
  const k = Kit(), N = MOBILE ? 2600 : 4400;
  for (let i = 0; i < N; i++) {
    const r = .3 + Math.pow(R(), .75) * 7.6, a = R() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r, seed = R();
    const h = (.1 + R() * .2) * (1.05 - r / 14), wid = .01 + R() * .016, lean = .03 + seed * .07, ang = R() * 6.283;
    const pts = [0, 1, 2, 3].map(j => { const t = j / 3; return new THREE.Vector3(x + Math.cos(ang) * lean * t * t, h * t, z + Math.sin(ang) * lean * t * t); });
    const sa = ang + Math.PI / 2, side = new THREE.Vector3(Math.cos(sa), 0, Math.sin(sa));
    kStrip(k, pts, [wid * .28, wid, wid * .8, wid * .18], side, 2, seed, .25 + R() * .65, [0, .06, .22, .5], new THREE.Vector3(-Math.sin(sa), .15, Math.cos(sa)), [x, z]);
  }
  const field = kMesh(k, paintMat('#8fa66c', '#637e67', '#c6ba79')); field.castShadow = false; paintGround.add(field);
  // Đối tượng của thư viện: mỗi cái có đồng hồ gió riêng để không đung đưa đồng loạt
  const put = (make, opts, x, z, s, rot) => {
    const a = make(opts); a.group.position.set(x, 0, z); a.group.scale.setScalar(s); a.group.rotation.y = rot;
    a.materials.forEach(m => paintPatch(m, true)); a.group.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    libAssets.push({a, off: R() * 30}); paintGround.add(a.group); return a;
  };
  for (let i = 0; i < (MOBILE ? 10 : 16); i++) { const a = R() * 6.283, r = 2.4 + R() * 5.5; put(GD.grass, {primary: R() < .5 ? '#8fa66c' : '#9cae6a', secondary: '#637e67', accent: '#c6ba79'}, Math.cos(a) * r, Math.sin(a) * r, .45 + R() * .45, R() * 6.283); }
  flowerClumps = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.07 + R() * .5, r = 2.8 + R() * 3.5; flowerClumps.push(put(GD.flower, {}, Math.cos(a) * r, Math.sin(a) * r, .55 + R() * .3, R() * 6.283)); }
  // Rừng nền: cây tán tròn và thông của thư viện, xa phía sau, mờ trong sương
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.283 + R() * .3, r = 17 + R() * 9, pine = R() < .45;
    put(pine ? GD.pineTree : GD.roundTree, pine ? {primary: R() < .5 ? '#477c59' : '#3f6e55'} : {primary: ['#7fa650', '#93b05a', '#c9a04a', '#6f9a4e'][Math.floor(R() * 4)], secondary: '#6d5240', accent: '#d9d27a'},
      Math.cos(a) * r, Math.sin(a) * r, 1.4 + R() * .9, R() * 6.283);
  }
}
// Khóm hoa trong vườn mang màu những cảm xúc gần đây
function tintFlowerClumps(cl) {
  const top = Object.entries(cl.dist || {}).sort((a, b) => b[1] - a[1]).map(([k]) => EMO[k].c);
  const base = ['#c896b4', '#e8a0b4', '#f0c860', '#a8b8e8', '#f2a07a', '#c7a6ee'];
  flowerClumps.forEach((f, i) => f.setOptions({primary: top.length ? top[i % top.length] : base[i]}));
}

/* ---------- Không khí: bầu trời & hạt ---------- */
const PN = 180, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PN * 3), pSeed = new Float32Array(PN);
for (let i = 0; i < PN; i++) { pSeed[i] = Math.random(); pPos.set([(Math.random() - .5) * 4, Math.random() * 4, (Math.random() - .5) * 4], i * 3); }
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const pMat = new THREE.PointsMaterial({map: DOT, size: .09, transparent: true, depthWrite: false, color: 0xffffff, opacity: .8});
const points = new THREE.Points(pGeo, pMat); scene.add(points);
let fx = 'fireflies', baseAmp = .03;
const FX = {sun: ['#ffd76a', .08, 'float'], fireflies: ['#e8ff9a', .09, 'float'], petals: ['#ffb3c6', .11, 'fall'], sparks: ['#ffcf7a', .07, 'rise'],
  rain: ['#a9c4ee', .05, 'rain'], wind: ['#d8ccf5', .08, 'swirl'], embers: ['#ff9a6a', .07, 'rise'], stars: ['#fff4d6', .06, 'float'], none: ['#ffffff', .05, 'float']};
function setMood(cl, at) {
  const today = S.checkins.filter(c => c.ts <= at && at - c.ts < DAY).slice(-1)[0];
  const e = today ? EMO[today.emotion] : cl.top ? EMO[cl.top] : null;
  fx = e ? e.fx : ['fireflies', 'sun', 'petals', 'fireflies', 'stars', 'wind'][S.genome.effect];
  const dark = matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark';
  const skyc = e ? e.sky : ['#dfeee6', '#f7efe2'];
  const top = new THREE.Color(dark ? '#0c1830' : '#7fb0e4').lerp(new THREE.Color(skyc[0]), dark ? .15 : .4), hor = new THREE.Color(skyc[1]).lerp(new THREE.Color(dark ? '#273350' : '#ffffff'), dark ? .8 : .05);
  SKY.top.value.copy(top); SKY.hor.value.copy(hor); SKY.bot.value.copy(hor); scene.fog.color.copy(hor);
  hemi.color.copy(lin(dark ? '#5a6a9a' : '#cfe3ff').lerp(lin(skyc[0]), .3)); hemi.intensity = (dark ? .5 : 1.0) * PI;
  sun.color.copy(lin(dark ? '#b9c8ff' : '#fff1d8')); sun.intensity = (dark ? .9 : 2.6) * PI;
  stage.style.setProperty('--sky', `linear-gradient(#${top.getHexString()}, #${hor.getHexString()})`);
  pMat.color.copy(lin(FX[fx][0])); pMat.size = FX[fx][1];
  // Nét cọ tự chiếu sáng: ban đêm dịu xuống ánh trăng, ban ngày ngả nhẹ theo màu trời của cảm xúc
  PAINT_TINT.value.set(dark ? '#7d88b0' : '#ffffff').lerp(new THREE.Color(skyc[1]), dark ? .1 : .06);
  tintFlowerClumps(cl);
}
function shade(hex, l) { return '#' + new THREE.Color(hex).offsetHSL(0, -.1, l * .6).getHexString(); }
function tickParticles(dt, t) {
  const mode = FX[fx][2];
  for (let i = 0; i < PN; i++) {
    const k = i * 3, s = pSeed[i];
    if (mode === 'rain') { pPos[k + 1] -= dt * (2.5 + s); if (pPos[k + 1] < 0) pPos[k + 1] = 4.5; }
    else if (mode === 'fall') { pPos[k + 1] -= dt * (.25 + s * .2); pPos[k] += Math.sin(t + s * 9) * dt * .2; if (pPos[k + 1] < 0) pPos[k + 1] = 4.2; }
    else if (mode === 'rise') { pPos[k + 1] += dt * (.3 + s * .4); pPos[k] += Math.sin(t * 2 + s * 9) * dt * .1; if (pPos[k + 1] > 4.5) pPos[k + 1] = .5; }
    else if (mode === 'swirl') { const a = dt * (.4 + s * .5), x = pPos[k], z = pPos[k + 2]; pPos[k] = x * Math.cos(a) - z * Math.sin(a); pPos[k + 2] = x * Math.sin(a) + z * Math.cos(a); pPos[k + 1] += Math.sin(t + s * 7) * dt * .2; }
    else { pPos[k] += Math.sin(t * .7 + s * 20) * dt * .08; pPos[k + 1] += Math.cos(t * .5 + s * 13) * dt * .06; pPos[k + 2] += Math.sin(t * .6 + s * 5) * dt * .08; }
  }
  pGeo.attributes.position.needsUpdate = true;
  pMat.opacity = mode === 'float' ? .55 + .35 * Math.sin(t * 2) : .8;
}

/* ---------- Camera quỹ đạo ---------- */
const target = new THREE.Vector3(0, 1.4, 0); let th = .6, ph = 1.46, rad = 6, idle = 0, zoomed = false;
const ptrs = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY}); idle = 0; });
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]; p.x = e.clientX; p.y = e.clientY;
    const dd = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { rad = clamp(rad * pinch / dd, 2.5, 14); zoomed = true; } pinch = dd; return;
  }
  th -= (e.clientX - p.x) * .008; ph = clamp(ph - (e.clientY - p.y) * .006, .35, 1.55); p.x = e.clientX; p.y = e.clientY; idle = 0;
});
const up = e => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); pinch = 0;
  if (p && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 6) pick(e);
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = 0; });
canvas.addEventListener('wheel', e => { e.preventDefault(); rad = clamp(rad * (1 + e.deltaY * .001), 2.5, 14); zoomed = true; }, {passive: false});
const ray = new THREE.Raycaster();
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera({x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1}, camera);
  const hit = ray.intersectObjects(blossoms, false)[0];
  if (hit) openMemory(hit.object.userData.mem);
}

/* ---------- Vòng lặp ---------- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now(), T = 0;
function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!renderer) return; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fitCam(); }
new ResizeObserver(resize).observe(stage);
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt; idle += dt;
  let lvl = 0;
  if (live) { live.an.getFloatTimeDomainData(live.buf); live.acc.push(live.buf, live.ctx.sampleRate, dt); lvl = clamp(live.acc.level * 8); }
  U.uT.value = reduce ? 0 : T; U.uAmp.value = baseAmp * (1 + lvl * 2.5); U.uFlutter.value = .25 + lvl * 3;
  // Gió của nét cọ 00GameDevs: hát hay nói to thì cây đung đưa nhanh hơn
  if (!reduce) { PAINT_T.value += dt * (1 + lvl * 2); for (const {a, off} of libAssets) a.materials[0].uniforms.uTime.value = PAINT_T.value + off; if (libTree && libTree.group.parent) libTree.update(dt * (1 + lvl)); }
  if (live && liveMeterEl && Math.floor(T * 4) !== Math.floor((T - dt) * 4)) liveMeterEl.innerHTML = `<div class="meter"><span>Đang nghe</span><div class="mbar"><i style="width:${Math.round(lvl * 100)}%"></i></div><span>${live.acc.vt.toFixed(0)}s</span></div>`;
  if (!reduce) tickParticles(dt, T);
  if (idle > 6 && !reduce && !ptrs.size) th += dt * .06;
  camera.position.set(target.x + rad * Math.sin(ph) * Math.sin(th), target.y + rad * Math.cos(ph), target.z + rad * Math.sin(ph) * Math.cos(th));
  camera.lookAt(target);
  blossoms.forEach(b => { if (b.isSprite) b.material.opacity = .35 + .25 * Math.sin(T * 2 + b.id); });
  if (renderer) renderer.render(scene, camera);
}

/* ---------- UI ---------- */
let pendingVoice = null, liveMeterEl = null, sending = false;
const toastEl = $('#toast'); let toastT;
function toast(s) { toastEl.textContent = s; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 4200); }
const canSend = () => { $('#saveBtn').disabled = sending || !($('#note').value.trim() || pendingVoice || live); };
$('#note').addEventListener('input', canSend);
document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + b.dataset.v);
});
function micButton(btn, meterEl, errEl, onDone) {
  btn.addEventListener('click', async () => {
    errEl.textContent = '';
    if (live) { const r = stopMic(); btn.textContent = 'Bật micro'; liveMeterEl = null; meters(meterEl, r); onDone(r); return; }
    try { await startMic(); btn.textContent = 'Dừng và phân tích'; liveMeterEl = meterEl; canSend(); }
    catch (e) { errEl.textContent = 'Không mở được micro ở đây. Bạn có thể chọn một tệp ghi âm thay thế.'; }
  });
}
function fileInput(inp, meterEl, errEl, onDone) {
  inp.addEventListener('change', async () => {
    errEl.textContent = ''; const f = inp.files[0]; if (!f) return;
    meterEl.innerHTML = '<p class="small">Đang phân tích...</p>';
    try { const r = await analyzeFile(f); meters(meterEl, r); onDone(r); } catch (e) { meterEl.innerHTML = ''; errEl.textContent = 'Không đọc được tệp âm thanh này.'; }
  });
}
micButton($('#micBtn'), $('#vMeters'), $('#vErr'), r => { pendingVoice = r; canSend(); if (r) toast('Cây đã nghe giọng bạn. Bấm “Gửi cho cây” nhé.'); });
fileInput($('#audioFile'), $('#vMeters'), $('#vErr'), r => { pendingVoice = r; canSend(); });

$('#saveBtn').addEventListener('click', () => send());
async function send() {
  if (sending) return;
  if (live) { const r = stopMic(); $('#micBtn').textContent = 'Bật micro'; liveMeterEl = null; meters($('#vMeters'), r); pendingVoice = r || pendingVoice; }
  const note = $('#note').value.trim(), voice = pendingVoice;
  if (!note && !voice) return;
  sending = true; canSend(); const btn = $('#saveBtn'); btn.textContent = 'Cây đang lắng nghe…';
  $('#reply').hidden = false; $('#reply').innerHTML = '<span class="small">Cây đang lắng nghe…</span>';
  const before = stats(nowT()), keep = $('#keep').checked && !!note;
  const f = await feel(note, voice, dayIndex(nowT(), S.plant.createdAt));
  const c = {id: Math.random().toString(36).slice(2, 10), ts: nowT(), emotion: f.emotion, intensity: f.intensity, by: f.by, va: [+(+f.valence).toFixed(2), +(+f.arousal).toFixed(2)], note: keep ? note : '', memory: keep};
  if (note) c.tf = tfLite(note); // chỉ giữ đặc trưng (số từ, chủ đề), không giữ nguyên văn nếu không lưu ký ức
  if (voice) c.voice = voice;
  S.checkins.push(c); store.save(S);
  const e = EMO[f.emotion], msg = f.crisis ? CRISIS_MSG : (f.reply || e.r[hashStr(c.id) % e.r.length]);
  $('#reply').innerHTML = `<b>${esc(S.plant.name)}:</b> ${esc(msg)}
    <div class="feel"><i class="sw" style="--c:${e.c}"></i>Cây cảm nhận bạn đang <b style="color:${e.c}">${e.n.toLowerCase()}</b> · ${['', 'nhẹ', 'vừa', 'rõ'][f.intensity]}</div>
    ${keep ? '<span class="small">Một hoa ký ức vừa được gắn lên cây.</span><br>' : ''}${before.todayCount >= 3 ? '<span class="small">Hôm nay cây đã nhận đủ điểm chăm sóc, nhưng bạn cứ kể tiếp, cây vẫn lắng nghe.</span>' : ''}`;
  $('#note').value = ''; $('#keep').checked = false; pendingVoice = null; $('#vMeters').innerHTML = ''; $('#audioFile').value = '';
  sending = false; btn.textContent = 'Gửi cho cây'; canSend();
  refresh(); if (!f.crisis) toast(`Cây cảm nhận: ${e.n} · ${['', 'nhẹ', 'vừa', 'rõ'][f.intensity]}`);
}

function openMemory(id) {
  const c = S.checkins.find(x => x.id === id); if (!c) return; const e = EMO[c.emotion];
  $('#memBody').innerHTML = `<h2 style="color:${e.c}">Hoa ${esc(e.n.toLowerCase())}</h2><p class="small">${new Date(c.ts).toLocaleString('vi-VN')} · ngày ${dayIndex(c.ts, S.plant.createdAt)}</p><p style="white-space:pre-wrap">${esc(c.note)}</p>`;
  $('#memModal').hidden = false;
}
$('#memClose').addEventListener('click', () => $('#memModal').hidden = true);
$('#memModal').addEventListener('click', e => { if (e.target.id === 'memModal') $('#memModal').hidden = true; });
$('#memList').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id;
  if (b.dataset.a === 'read') openMemory(id);
  else if (b.dataset.a === 'del') {
    if (b.dataset.armed) { S.checkins = S.checkins.filter(c => c.id !== id); store.save(S); refresh(); toast('Đã xóa ký ức khỏi máy.'); }
    else { b.dataset.armed = 1; b.textContent = 'Bấm lần nữa để xóa'; }
  }
});

function bars(rows) { return rows.map(([n, x, c]) => `<div class="meter"><span>${n}</span><div class="mbar"><i style="width:${Math.round(clamp(x / 100) * 100)}%;${c ? '--c:' + c : ''}"></i></div><span>${Math.round(x)}</span></div>`).join(''); }
function fmt(t) { return new Date(t).toLocaleDateString('vi-VN', {day: 'numeric', month: 'numeric'}); }
function syncStyle() {}
function refresh(at = nowT(), quiet) {
  const {st, cl} = buildTree(at), d = st.day; syncStyle();
  $('#pName').textContent = S.plant.name;
  $('#pMeta').textContent = `Ngày ${d} · ${stageOf(d)}`;
  $('#pBar').style.width = Math.max(2, st.growth) + '%';
  const top = cl.top ? EMO[cl.top] : null;
  $('#cName').textContent = top ? top.n : 'Chưa có'; $('#cName').style.color = top ? top.c : '';
  $('#cDesc').textContent = !top ? 'Kể cho cây nghe hôm nay của bạn.' : `${cl.a > .2 ? 'Tán đang mở rộng' : cl.a < -.2 ? 'Tán khép mềm' : 'Tán cân bằng'}, ${cl.v > .2 ? 'cành vươn về nắng' : cl.v < -.2 ? 'cành rủ như liễu' : 'cành thong thả'}.`;
  $('#capInfo').textContent = `Hôm nay: ${Math.min(3, st.todayCount)}/3 điểm chăm sóc`;
  $('#stats').innerHTML = bars([['Tăng trưởng', st.growth], ['Sức sống', st.vitality], ['Gắn bó', st.bond], ['Giai điệu', st.melody], ['Chăm sóc', st.care], ['Độ hiếm', st.rarity]]);
  $('#mdot').style.left = (50 + cl.v * 42) + '%'; $('#mdot').style.top = (50 - cl.a * 40) + '%';
  $('#dist').innerHTML = Object.keys(cl.dist).length ? bars(Object.entries(cl.dist).sort((a, b) => b[1] - a[1]).map(([k, x]) => [EMO[k].n, x * 100, EMO[k].c])) : '<p class="small">Chưa có lần ghé thăm nào gần đây.</p>';
  const G = previewSp != null ? makeGenome(S.plant, previewSp) : S.genome, sp = SPECIES[G.sp], inf = S.genome.inf;
  $('#pSp').textContent = sp.n + (previewSp != null ? ' (xem thử)' : '');
  const hits = Object.entries(inf.tf.hits).sort((a, b) => b[1].length - a[1].length).slice(0, 4);
  const v = S.plant.voice;
  $('#genome').innerHTML = `<p><b>${esc(sp.n)}</b>: ${esc(sp.why)}.</p>${rankHtml(inf)}
    <p class="small">${hits.length ? 'Những ý trong lời kể: ' + hits.map(([k, w]) => `${esc(w.join(', '))} (${esc(SPECIES.find(x => x.id === k).n)})`).join('; ') + '.' : 'Lời kể không chứa chủ đề rõ, hạt giống dựa nhiều hơn vào nhịp câu và giọng nói.'}
    ${v ? ` Giọng nói: năng lượng ${Math.round(v.energy * 100)}, biến thiên cao độ ${Math.round(v.pitchVar * 100)}, độ mềm ${Math.round(v.softness * 100)}.` : ' Chưa dùng giọng nói lúc gieo hạt.'}
    Câu trung bình ${inf.tf.avgLen.toFixed(0)} từ.</p>
    <p class="small">Cao ${G.height.toFixed(2)} · ${G.depth} cấp cành · góc cành ${Math.round(G.angle * 57)}° · độ uốn ${G.curl.toFixed(2)} · mật độ lá ${G.leafDensity.toFixed(1)}. Đây là ánh xạ sáng tạo từ lời kể và giọng nói, không phải đánh giá tính cách.</p>`;
  const ms = S.checkins.filter(c => c.memory).slice().reverse();
  $('#memList').innerHTML = ms.length ? ms.map(c => `<li><i class="sw" style="--c:${EMO[c.emotion].c}"></i><div class="txt">${esc(c.note.slice(0, 90))}${c.note.length > 90 ? '…' : ''}<br><time>${fmt(c.ts)} · ${EMO[c.emotion].n}</time></div><div class="row"><button data-a="read" data-id="${c.id}">Đọc</button><button data-a="del" data-id="${c.id}">Xóa</button></div></li>`).join('') : '<li class="small">Chưa có hoa ký ức. Khi tâm sự, đánh dấu “Lưu thành hoa ký ức”.</li>';
  $('#msList').innerHTML = MILESTONES.map(([k, n, s]) => `<li class="ms"><span style="width:4.5em;flex:none">${d >= k ? '<b>Ngày ' + k + '</b>' : 'Ngày ' + k}</span><div class="txt"><b style="color:${d >= k ? '' : 'var(--soft)'}">${n}</b><br><span class="small">${s}</span></div></li>`).join('');
  const lg = S.checkins.slice(-40).reverse();
  $('#logList').innerHTML = lg.length ? lg.map(c => `<li><i class="sw" style="--c:${EMO[c.emotion].c}"></i><div class="txt">${EMO[c.emotion].n} · ${['', 'nhẹ', 'vừa', 'rõ'][c.intensity]}${c.voice ? ' · có giọng nói' : ''}${c.memory ? ' · ký ức' : ''}</div><time>Ngày ${dayIndex(c.ts, S.plant.createdAt)}</time></li>`).join('') : '<li class="small">Chưa có lần ghé thăm nào.</li>';
  const hit = MILESTONES.find(m => m[0] === d);
  if (hit && !quiet && S.lastMs !== d) { S.lastMs = d; store.save(S); setTimeout(() => toast(`${hit[1]}: ${hit[2]}`), 600); }
}

$('#lapseBtn').addEventListener('click', () => {
  const end = nowT(), total = dayIndex(end, S.plant.createdAt); let i = 1;
  const step = () => { const at = Math.min(end, S.plant.createdAt + (i - .5) * DAY); refresh(at, true); if (i < total) { i += Math.max(1, Math.round(total / 45)); setTimeout(step, 110); } else refresh(); };
  step();
});
$('#expBtn').addEventListener('click', () => {
  const s = JSON.stringify(S, null, 1); $('#io').value = s; $('#ioMsg').textContent = 'Dữ liệu đã hiện ở ô dưới.';
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], {type: 'application/json'})); a.download = 'living-garden.json'; a.click(); } catch (e) {}
});
$('#copyBtn').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#io').value || JSON.stringify(S)); $('#ioMsg').textContent = 'Đã sao chép.'; } catch (e) { $('#ioMsg').textContent = 'Không sao chép được; hãy chọn và sao chép thủ công.'; } });
$('#impBtn').addEventListener('click', () => {
  try { const d = migrate(JSON.parse($('#io').value)); if (!d) throw 0; d.genome = makeGenome(d.plant); S = d; store.save(S); refresh(); $('#ioMsg').textContent = 'Đã nhập.'; }
  catch (e) { $('#ioMsg').textContent = 'Dữ liệu không hợp lệ.'; }
});
$('#wipeBtn').addEventListener('click', e => {
  const b = e.currentTarget; if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Bấm lần nữa để xóa hẳn'; return; }
  store.wipe(); location.reload();
});
$('#demoBtn').addEventListener('click', () => { loadDemo(); });

/* ---------- Gieo hạt: cây được suy ra, người dùng không chọn dáng ---------- */
let oVoice = null, previewT;
micButton($('#oMic'), $('#oMeters'), $('#oErr'), r => { oVoice = r; onbPreview(); });
fileInput($('#oFile'), $('#oMeters'), $('#oErr'), r => { oVoice = r; onbPreview(); });
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function dictation(btn, ta, errEl, after) {
  if (SR) btn.hidden = false;
  btn.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    try {
      rec = new SR(); rec.lang = 'vi-VN'; rec.continuous = true; rec.interimResults = false;
      rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) ta.value += (ta.value ? ' ' : '') + e.results[i][0].transcript; after(); };
      rec.onend = () => { rec = null; btn.textContent = 'Nói thành chữ'; };
      rec.onerror = () => { errEl.textContent = 'Không chuyển giọng nói thành chữ được ở đây. Bạn có thể gõ thay.'; };
      rec.start(); btn.textContent = 'Dừng nói';
    } catch (e) { rec = null; errEl.textContent = 'Thiết bị không hỗ trợ chuyển giọng nói thành chữ.'; }
  });
}
dictation($('#oDictate'), $('#oStory'), $('#oErr'), () => onbPreview());
dictation($('#dictate'), $('#note'), $('#vErr'), () => canSend());

function rankHtml(inf, n = 3) {
  return inf.rank.slice(0, n).map(r => `<div class="meter"><span>${SPECIES[r.i].n}</span><div class="mbar"><i style="width:${Math.round(r.p * 100)}%"></i></div><span>${Math.round(r.p * 100)}%</span></div>`).join('');
}
function onbPreview() {
  clearTimeout(previewT);
  previewT = setTimeout(() => {
    const story = $('#oStory').value, ok = story.trim().length >= 15 || oVoice;
    $('#oGo').disabled = !ok;
    if (!ok) { $('#oLean').innerHTML = '<p class="small">Kể ít nhất một câu, hoặc ghi âm giọng nói, để hạt giống bắt đầu thành hình.</p>'; return; }
    const inf = infer(story, oVoice);
    $('#oLean').innerHTML = `<p class="small">Hạt giống đang nghiêng về:</p>${rankHtml(inf)}`;
    const keep = S; plant({name: '', story, voice: oVoice}, Date.now() - 34 * DAY); buildTree(nowT()); S = keep;
  }, 350);
}
$('#oStory').addEventListener('input', onbPreview);
function plant(p, createdAt) {
  S = {version: 2, plant: {id: Math.random().toString(36).slice(2), createdAt, ...p}, checkins: [], settings: {dayOff: 0}};
  S.genome = makeGenome(S.plant); S.plant.spId = SPECIES[S.genome.sp].id; return S;
}
$('#onbForm').addEventListener('submit', async e => {
  e.preventDefault(); if (live) { oVoice = stopMic() || oVoice; } if (rec) rec.stop();
  const story = $('#oStory').value.trim(); if (story.length < 15 && !oVoice) return;
  const useAi = aiOn(), go = $('#oGo');
  let aiSp = null, f = feelLocal(story, oVoice);
  if (useAi) {
    go.disabled = true; go.textContent = 'Hạt giống đang lắng nghe…';
    try { const a = await aiAsk('seed', story, oVoice, 0); aiSp = a.species; f = {...a, crisis: a.crisis || f.crisis}; } catch (err) { /* lặng lẽ dùng bộ đọc trên máy */ }
    go.textContent = 'Gieo hạt'; go.disabled = false;
  }
  plant({name: $('#oName').value.trim() || 'Mầm Nhỏ', story, voice: oVoice, ...(aiSp ? {aiSp} : {})}, Date.now());
  // Lời kể đầu tiên là hoa ký ức đầu tiên (người dùng có thể xóa); cảm xúc do cây tự cảm nhận
  if (story && $('#oKeep').checked) S.checkins.push({id: 'first', ts: Date.now(), emotion: f.emotion, intensity: f.intensity, by: f.by, note: story, memory: true, tf: tfLite(story)});
  store.save(S); $('#onb').hidden = true; refresh();
  toast(f.crisis ? CRISIS_MSG : `First Whisper: từ lời kể của bạn, hạt giống chọn trở thành cây ${SPECIES[S.genome.sp].n}.${f.reply ? ' ' + f.reply : ''}`);
});
const tfLite = s => { const t = textFeatures(s); return {words: t.words, themes: t.themes, excl: t.excl, ques: t.ques}; };
const DEMO_STORY = 'Mình nhớ nhất là những mùa hè ở sân trường, ngồi dưới gốc cây với bạn bè. Tuổi trẻ trôi nhanh quá! Giờ mình đi làm ở phố, sáng nào cũng ghé quán cà phê nhỏ đầu hẻm. Mình thích vẽ và nghe nhạc, mong một ngày được đi du lịch thật xa.';
function loadDemo() {
  const start = Date.now() - 44 * DAY - 3 * 3600e3;
  plant({name: 'Mây Chiều', story: DEMO_STORY, voice: {energy: .72, pitchVar: .62, rhythm: .6, softness: .55, voiced: 40, pitch: 215, stability: .65}}, start);
  const R = rng(42), seq = ['calm','joy','grateful','tired','sad','calm','excited','anxious','joy','grateful','calm','angry','sad','joy'];
  const notes = {0: DEMO_STORY, 3: 'Hôm nay mình bắt đầu học vẽ màu nước.', 11: 'Mưa cả ngày, đọc xong một cuốn sách hay.', 19: 'Gọi điện cho mẹ, nói chuyện rất lâu.', 27: 'Hoàn thành dự án đầu tiên ở chỗ làm mới!', 38: 'Đi dạo ven hồ lúc hoàng hôn.'};
  for (let d = 0; d < 45; d++) {
    if (R() < .22 && !notes[d]) continue;
    const n = 1 + (R() < .3 ? 1 : 0);
    for (let j = 0; j < n; j++) {
      const em = seq[Math.floor(R() * seq.length)];
      const c = {id: 'demo' + d + j, ts: start + d * DAY + (9 + j * 6) * 3600e3, emotion: notes[d] && !j ? 'grateful' : em, intensity: 1 + Math.floor(R() * 3), note: '', memory: false};
      if (notes[d] && !j) { c.note = notes[d]; c.memory = true; c.tf = tfLite(notes[d]); }
      if (R() < .25) c.voice = {energy: +(.3 + R() * .6).toFixed(2), pitchVar: .4, rhythm: .4, softness: .5, voiced: 20, pitch: 200, stability: .6 + R() * .3};
      S.checkins.push(c);
    }
  }
  S.demo = true; store.save(S); $('#onb').hidden = true; refresh();
  toast('Đây là cây mẫu 45 ngày với dữ liệu minh họa. Vào Cài đặt để xóa và gieo hạt của bạn.');
}
$('#oDemo').addEventListener('click', loadDemo);

/* ---------- Khởi động ---------- */
S = store.load();
if (S) { S.genome = makeGenome(S.plant); refresh(); }
else { plant({name: 'Hạt giống của bạn', story: DEMO_STORY}, Date.now() - 34 * DAY); refresh(); S = null; $('#onb').hidden = false; onbPreview(); }
resize(); requestAnimationFrame(loop);
window.__lg = {get S() { return S; }, get tg() { return treeGroup; }, mk: i => makeGenome(S.plant, i), sk: G => skeleton(G, {spread: 1, curl: 0, lift: 0, droop: 0, leaf: 1}, false), refresh, loadDemo, setSp: i => { previewSp = i; refresh(); }};
}
