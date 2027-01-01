/* DÀN Ý CỦA BÀI MẪU, theo kiểu trong bộ tài liệu tháng 12/2026.
   T2: note = lưu ý khi đọc đề, pos = lập trường, b1/b2 = các ý của thân bài [nhãn, nội dung].
   Khung câu mở đoạn không ghi ở đây: trang tự lấy từ bài mẫu.
   T1: phần chia nhóm nằm sẵn trong task1.js; ở đây chỉ ghi thì. */
(function () {
  const O = {};
  O.D3 = {
    note: 'Đề giao trách nhiệm cho người dân. Hãy hỏi: việc nào họ làm được, việc nào vượt khả năng của họ?',
    pos: 'Đồng ý một phần. Người dân tự lo hành vi của mình, còn chính quyền vẫn phải cung cấp dịch vụ và thực thi quy định.',
    b1: [['Người dân làm được gì', 'Họ kiểm soát việc nhỏ hằng ngày: bỏ rác đúng thùng, phân loại, không xả rác → cống không tắc, không gian chung không hư.'], ['Ví dụ', 'Cư dân một chung cư thống nhất cách tái chế và báo ban quản lý khi khu chứa rác rò rỉ.'], ['Giới hạn', 'Không có điểm tập kết hay dịch vụ thu gom thì bắt dân chịu hết trách nhiệm là không công bằng.']],
    b2: [['Việc của chính quyền', 'Thùng rác, thu gom, thoát nước, xử lý nước thải và kiểm tra doanh nghiệp là những hệ thống cá nhân không tự làm được.'], ['Ví dụ', 'Một nhà phân loại rác kỹ, nhưng rác lại bị đổ ở bãi không kiểm soát → công sức gần như vô ích.'], ['Chốt', 'Giao việc rõ cho dân, đồng thời bảo đảm có dịch vụ để họ làm được.']]
  };
  O.D5 = {
    note: 'Chú ý hai từ "all" và "only a few". Cả hai đều cực đoan, nên lối giữa là điểm mạnh.',
    pos: 'Nghiêng về bảo vệ rộng: giữ đa dạng sinh học nói chung, nhưng dồn sức nhiều nhất cho loài và môi trường sống nguy cấp.',
    b1: [['Phía chỉ bảo vệ vài loài', 'Nhân sự, đất và tiền đều có hạn; chia đều thì loài sắp tuyệt chủng không được cứu kịp.'], ['Ví dụ', 'Một nhóm bảo tồn dồn ít nhân viên vào việc chống săn trộm một loài đang cực kỳ nguy cấp.'], ['Điểm yếu', 'Chọn loài chỉ vì nó nổi tiếng hay đẹp là dùng tiền công chưa hợp lý.']],
    b2: [['Phản biện', 'Chỉ lo loài nổi tiếng thì bỏ sót côn trùng, nấm, thực vật → mất một mắt xích, loài khác bị kéo theo.'], ['Ví dụ', 'Côn trùng thụ phấn cho cây nuôi chim; chỉ bảo vệ chim thì không chạm tới gốc vấn đề.'], ['Hướng tốt hơn', 'Bảo vệ môi trường sống trên diện rộng, rồi cấp thêm tiền theo bằng chứng và mức đe dọa.']]
  };
  O.D7 = {
    note: 'Hai từ dễ bỏ sót: "every" và "large". Đồng ý với không gian công cộng chưa chắc là đồng ý với "large".',
    pos: 'Đồng ý rằng nơi nào cũng cần không gian công cộng, nhưng diện tích phải theo nhu cầu và quỹ đất địa phương.',
    b1: [['Lý do 1: sức khỏe và gắn kết', 'Công viên miễn phí → ai cũng có chỗ đi bộ, tập luyện, gặp hàng xóm.'], ['Lý do 2: nhiều nhóm cùng dùng', 'Trẻ em có sân chơi an toàn, người lớn tuổi có lối đi và ghế nghỉ, cây xanh làm khu đông đúc dễ chịu hơn khi nóng.'], ['Chốt', 'Vì vậy phải quy hoạch chủ động, không phó mặc may rủi.']],
    b2: [['Phản biện từ "large"', 'Thị trấn nhỏ có thể phải chọn giữa mua đất lớn và sửa đường, thoát nước; công viên to ở rìa thành phố lại khó tới.'], ['Ví dụ', 'Vài công viên nhỏ gần nhà, chăm sóc tốt, có ích hơn một khu xanh lớn phải đi xa.'], ['Tiêu chí quyết định', 'Dân số, khoảng cách đi bộ, quỹ đất và chi phí bảo trì.']]
  };
  O.D15 = {
    note: 'Cụm "in the same way as adults" là trọng tâm. Bàn về mức độ giống nhau, đừng chỉ bàn có nên phạt hay không.',
    pos: 'Không đồng ý với án giống hệt. Tội nặng phải có hậu quả rõ ràng, nhưng án cần xét độ trưởng thành và khả năng cải tạo.',
    b1: [['Nhượng bộ', 'Nạn nhân đáng được thừa nhận tổn hại, người phạm tội phải chịu trách nhiệm; phạt rõ ràng cũng giúp ngăn tái phạm.'], ['Ví dụ', 'Người trẻ bị thuê vận chuyển hàng cấm vẫn phải bị xử lý chính thức, để người lớn không lợi dụng họ.'], ['Giới hạn', 'Chịu trách nhiệm không có nghĩa là án của người lớn luôn phù hợp.']],
    b2: [['Phản biện', 'Khả năng phán đoán và tự kiểm soát còn đang phát triển → dễ bị bạn bè hay lợi ích trước mắt lôi kéo.'], ['Cách xử lý phù hợp', 'Giáo dục, tư vấn, giám sát, và giam giữ riêng khi cần → vừa bảo vệ công chúng vừa mở đường thay đổi.'], ['Ví dụ', 'Thiếu niên phạm tội nặng lần đầu: hạn chế tự do kèm chương trình cải tạo chuyên sâu.']]
  };
  O.F4 = {
    note: '"The best way" là từ tuyệt đối. Hãy tách: đúng với nghề nào, không đúng với nghề nào?',
    pos: 'Đại học vẫn thiết yếu cho một số nghề, nhưng học nghề, kinh nghiệm và khởi nghiệp cũng dẫn đến thành công.',
    b1: [['Phía ủng hộ đại học', 'Y khoa, kỹ thuật, luật cần kiến thức chuyên sâu và bằng cấp chính thức → bỏ qua đại học là đóng cửa vào nghề.'], ['Lợi ích thêm', 'Thực tập, nghiên cứu và mối liên hệ với nhà tuyển dụng.'], ['Ví dụ', 'Bác sĩ phải học khoa học và thực hành có giám sát trước khi tự chữa bệnh.']],
    b2: [['Phản biện', 'Nhiều nghề coi trọng kỹ năng, sự đáng tin và kinh nghiệm hơn bằng cấp.'], ['Ví dụ', 'Thợ điện, đầu bếp, kỹ thuật viên đi từ khóa nghề và học việc; người khác tự mở doanh nghiệp.'], ['Điều kiện', 'Tốn ít tiền và thời gian hơn, nhưng vẫn cần đào tạo và kỷ luật → tùy nghề và tùy cách mỗi người hiểu "thành công".']]
  };
  O.F5 = {
    note: 'Từ khóa là "full" và mọi sinh viên. Bạn có thể ủng hộ hỗ trợ mà vẫn phản đối miễn phí đại trà.',
    pos: 'Không đồng ý với miễn phí cho tất cả. Tiền công nên xóa rào cản cho sinh viên không đủ khả năng chi trả.',
    b1: [['Nhượng bộ: vì sao cần hỗ trợ', 'Năng lực không nên bị thu nhập gia đình chặn lại → trợ cấp giúp chọn ngành theo khả năng.'], ['Ví dụ', 'Sinh viên điều dưỡng đủ điều kiện nhưng thiếu tiền nhận trợ cấp và học xong; xã hội có thêm người làm nghề.'], ['Giới hạn', 'Mục tiêu là gỡ rào cản, không phải miễn phí bất kể hoàn cảnh.']],
    b2: [['Phản biện', 'Trả cho mọi người tốn ngân sách lớn, kể cả cho nhà khá giả → bớt tiền cho trường học, bệnh viện, giao thông.'], ['Giải pháp công bằng hơn', 'Trợ cấp toàn phần cho người thu nhập thấp, học bổng cho người giỏi hoặc ngành thiếu người, khoản vay trả theo thu nhập.'], ['Điều kiện', 'Tiêu chí rõ ràng và bảo vệ người mới ra trường lương thấp.']]
  };
  O.D2 = {
    note: 'Hai câu hỏi: vì sao, và tốt hay xấu. Trả lời cả hai ngay ở mở bài.',
    pos: 'Do công nghệ rẻ hơn và doanh nghiệp đua tốc độ. Nhìn chung tích cực, nếu người dùng biết cân nhắc.',
    b1: [['Nguyên nhân 1', 'Điện thoại, internet nhanh, thanh toán số → đặt lịch, chuyển tiền, gọi đồ ăn chỉ vài thao tác.'], ['Nguyên nhân 2', 'Khách dễ so sánh và đổi nhà cung cấp → doanh nghiệp phải phản hồi nhanh.'], ['Ví dụ', 'Ứng dụng giao đồ ăn gửi đơn thẳng tới nhà hàng và người giao gần đó.']],
    b2: [['Mặt tích cực', 'Bớt thời gian chết: gia hạn giấy tờ trong giờ nghỉ, đặt tạp hóa mà không phải để con ở nhà một mình.'], ['Mặt trái', 'Quá nhanh nên dễ quyết định khi chưa nghĩ kỹ; mua một chạm nhiều món rẻ cộng lại thành số tiền lớn.'], ['Cách giảm rủi ro', 'Đặt giới hạn chi tiêu, so sánh, và chọn cách chậm hơn cho việc cần suy nghĩ.']]
  };
  O.D4 = {
    note: '"Outweigh" đòi hỏi cân hai bên. Chỉ liệt kê lợi và hại là chưa trả lời đề.',
    pos: 'Lợi lớn hơn hại khi thu nhập ổn định và gia đình có kế hoạch giữ liên lạc.',
    b1: [['Bất lợi 1: tình cảm', 'Xa người thân → lỡ việc nhà, không chăm được cha mẹ ốm, dễ cô đơn.'], ['Bất lợi 2: chi phí', 'Tiền thuê nhà, đi lại, chăm trẻ ăn vào phần lương tăng thêm.'], ['Ví dụ', 'Lương thành phố cao hơn, nhưng phần lớn khoản tăng đi vào chỗ ở và các chuyến về quê.']],
    b2: [['Lợi ích 1: việc làm', 'Thị trường lớn hơn → đào tạo, thăng tiến, hợp đồng ổn định; dư tiền thì gửi về quê.'], ['Lợi ích 2: lâu dài', 'Kinh nghiệm mở thêm lựa chọn, kể cả khi sau này trở về.'], ['Ví dụ', 'Kỹ thuật viên trẻ ra trung tâm vùng học nghề rồi ứng tuyển vị trí cao gần nhà.'], ['Điều kiện', 'Lợi nhất khi có kế hoạch, việc ổn định và liên lạc đều.']]
  };
  O.D12 = {
    note: 'Hai câu hỏi: vì sao có luật, và tốt hay xấu. Đừng biến bài thành "làm nhiều có hại".',
    pos: 'Luật có để bảo vệ người lao động. Đây là thay đổi tích cực, nếu vẫn linh hoạt hợp lý và trả công bằng.',
    b1: [['Nguyên nhân 1: thế yếu', 'Người cần việc để trả tiền nhà khó từ chối tăng ca → chủ có thể lợi dụng.'], ['Nguyên nhân 2: an toàn', 'Làm quá giờ → thiếu ngủ, mất tập trung → dễ sai khi lái xe, vận hành máy, chăm bệnh nhân.'], ['Ví dụ', 'Tài xế giao hàng mệt phản ứng chậm, nguy hiểm cho mình và người khác.']],
    b2: [['Mặt tích cực', 'Ranh giới rõ giữa làm và nghỉ → sức khỏe, gia đình; khó bắt làm thêm không lương.'], ['Mặt trái', 'Trần quá cứng làm giảm thu nhập của người tự nguyện tăng ca và gây khó cho nghề theo mùa.'], ['Phản biện', 'Không cần bỏ luật, chỉ cần phân biệt bị ép với tự nguyện: đặt trần, giờ nghỉ, ngoại lệ có lương và giám sát.']]
  };
  O.D17 = {
    note: 'Đề nói về tuổi. Hãy hỏi: tuổi có phải tiêu chí đúng để chọn lãnh đạo không?',
    pos: 'Đồng ý một phần. Trao cơ hội công bằng cho người trẻ, nhưng chọn theo năng lực và khả năng phán đoán, không theo tuổi.',
    b1: [['Điểm mạnh của người trẻ', 'Quen công cụ mới, hiểu khách và nhân viên trẻ, dám chất vấn quy trình cũ.'], ['Ví dụ', 'Quản lý trẻ ở công ty dịch vụ số thấy ngay chỗ cần sửa vì họ cũng là người dùng.'], ['Giới hạn', 'Không phải người trẻ nào cũng biết quản lý người và ngân sách.']],
    b2: [['Phản biện', 'Lãnh đạo cần phán đoán, giao tiếp, chịu trách nhiệm; những thứ này thường đến qua nhiều năm và nhiều lần sai.'], ['Ví dụ', 'Giỏi công nghệ nhưng chưa từng xử lý xung đột thì dễ lúng túng khi nhân viên bất đồng.'], ['Cân bằng lại', 'Kinh nghiệm cũng không bảo đảm năng lực → dùng tiêu chí rõ, cố vấn, đào tạo, mở cho mọi độ tuổi.']]
  };
  O.D18 = {
    note: 'Để ý "instead of visiting a doctor": thay thế, không phải bổ sung. Đây là chỗ để phân biệt tốt và xấu.',
    pos: 'Do khám bệnh chậm và tốn, còn mạng thì miễn phí và có ngay. Tích cực khi bổ sung cho bác sĩ, tiêu cực khi thay thế bác sĩ.',
    b1: [['Nguyên nhân 1: tiện và rẻ', 'Tra tại nhà bất cứ lúc nào, hữu ích khi phòng khám xa, chờ lâu hoặc lo chi phí.'], ['Nguyên nhân 2: riêng tư', 'Dễ tìm hiểu chuyện nhạy cảm trước khi nói với người khác.'], ['Ví dụ', 'Người bị phát ban nhẹ đọc trang y tế uy tín để biết cần ghi lại gì trước khi gặp dược sĩ.']],
    b2: [['Mặt nguy hiểm', 'Trang web không khám, không biết bệnh sử, không xét nghiệm → cùng triệu chứng nhưng dễ hiểu sai.'], ['Ví dụ', 'Người khó chịu ở ngực đọc mạng rồi cho là vô hại, trong khi có thể cần cấp cứu.'], ['Cách dùng đúng', 'Dùng mạng để chuẩn bị câu hỏi; chẩn đoán và điều trị để bác sĩ quyết định.']]
  };
  O.D8 = {
    note: '"Impossible" là từ tuyệt đối. Định nghĩa lại "có trách nhiệm" là chìa khóa để phản biện.',
    pos: 'Không đồng ý. Du lịch có trách nhiệm không cần tác động bằng không, chỉ cần giảm tác hại tránh được và tôn trọng địa phương.',
    b1: [['Nhượng bộ', 'Du lịch luôn có khí thải, rác, tốn nước và điện; du khách cũng có thể xem nhẹ phong tục.'], ['Ví dụ', 'Đảo nhỏ quá tải rác và thiếu nước khi khách vượt khả năng phục vụ.'], ['Phản biện nhẹ', 'Điều này chứng minh du lịch không vô hại, không chứng minh lựa chọn có trách nhiệm là bất khả thi.']],
    b2: [['Du khách làm được gì', 'Đi xe chung, tránh nhựa dùng một lần, theo quy định địa phương, tiêu tiền ở quán và hướng dẫn viên bản địa.'], ['Doanh nghiệp và chính quyền', 'Khách sạn quản lý nước; điểm đến giới hạn số khách ở nơi nhạy cảm.'], ['Ví dụ', 'Đi đúng lối mòn và thuê hướng dẫn viên địa phương → ít phá môi trường, thêm việc làm.'], ['Chốt', 'Đây là nỗ lực chung, không ai phải hoàn hảo một mình.']]
  };
  O.D16 = {
    note: 'Phân biệt "undo" (đảo ngược) với "improve" (cải thiện). Hai phía thật ra đang nói về hai việc khác nhau.',
    pos: 'Một số mất mát là vĩnh viễn, nhưng chưa muộn để ngăn thiệt hại thêm và phục hồi một phần.',
    b1: [['Phía cho là đã muộn', 'Loài tuyệt chủng không quay lại; ô nhiễm nằm lâu trong đất và nước dù nguồn đã dừng.'], ['Ví dụ', 'Chặt rừng già rồi trồng lại vẫn mất nhiều thập kỷ mới có môi trường sống phức tạp như cũ.'], ['Chốt', 'Phục hồi có giới hạn, đừng hứa trả mọi nơi về như trước.']],
    b2: [['Phản biện', 'Cải thiện khác với đảo ngược hoàn toàn: giữ rừng còn lại, siết xả thải, tốt hơn về giao thông công cộng.'], ['Ví dụ', 'Phục hồi đất ngập nước → lọc nước tốt hơn, chim có chỗ kiếm ăn, dù không giống hệt xưa.'], ['Đòn kết', 'Vì có thiệt hại không sửa được, phòng ngừa càng cấp bách chứ không vô nghĩa.']]
  };
  O.F6 = {
    note: 'Đề có hai loại giao lưu: kinh doanh và văn hóa. Nên chạm cả hai.',
    pos: 'Giao lưu có lợi về kinh tế và giáo dục, nhưng cộng đồng phải chủ động hỗ trợ văn hóa địa phương.',
    b1: [['Lợi ích kinh tế', 'Thêm thị trường, việc làm, kinh nghiệm qua dự án và đầu tư quốc tế.'], ['Lợi ích văn hóa', 'Âm nhạc, ẩm thực, phim, sách → hiểu lối sống khác.'], ['Ví dụ', 'Công ty thiết kế địa phương ghép kỹ thuật nước ngoài với hoa văn quê mình → sản phẩm mới, không mất gốc.'], ['Giới hạn', 'Cần luật công bằng để nhà sản xuất nhỏ cạnh tranh được.']],
    b2: [['Lo ngại có cơ sở', 'Truyền thông và thương hiệu lớn mạnh vốn → tiếng địa phương và nghệ sĩ trong nước bị lấn át.'], ['Phản biện', 'Ảnh hưởng không chỉ đi một chiều: người ta nhận cái mới mà vẫn giữ điều mình trân trọng.'], ['Giải pháp', 'Trường dạy lịch sử và ngôn ngữ, ngân sách hỗ trợ nghệ thuật, đài ưu tiên nội dung trong nước.']]
  };
  O.D10 = {
    note: 'Đừng ép chọn một bên. Hãy hỏi: việc nào hợp học nhóm, việc nào hợp học một mình?',
    pos: 'Cả hai đều hữu ích nhưng phục vụ mục đích khác nhau, nên kết hợp theo nhiệm vụ.',
    b1: [['Phía học nhóm', 'Giải thích cho người khác và nghe cách hiểu khác → lộ ra lỗ hổng, có phản hồi, luyện giao tiếp.'], ['Ví dụ', 'Nhóm ôn khoa học lần lượt giải thích một quy trình, người còn lại hỏi.'], ['Giới hạn', 'Nhóm không chuẩn bị rất dễ lạc đề → phải có vai trò và mục tiêu.']],
    b2: [['Phía học một mình', 'Tự kiểm soát giờ và tốc độ, lặp lại chỗ khó, kiểm tra xem mình có nhớ thật không.'], ['Ví dụ', 'Tự giải toán trước, rồi gặp bạn để so cách làm và sửa lỗi.'], ['Chốt', 'Đọc và luyện tập thì làm một mình; thảo luận và ôn tập thì làm nhóm.']]
  };
  O.F2 = {
    note: '"Nothing more than" là cụm tuyệt đối. Chỉ cần chỉ ra một vai trò khác là phản biện được.',
    pos: 'Thể thao có tính giải trí, nhưng vai trò xã hội rộng hơn: sức khỏe, gắn kết và kinh tế.',
    b1: [['Phía coi là giải trí', 'Chơi bóng sau giờ làm, xem giải lớn → thư giãn, và thư giãn vốn đã có giá trị.'], ['Ví dụ', 'Giải đấu địa phương làm cư dân vui, quán cà phê gần đó thêm khách.'], ['Giới hạn', 'Cách nhìn này bỏ qua người thường xuyên tham gia, chỉ thấy người ngồi xem.']],
    b2: [['Vai trò 1: sức khỏe', 'Vận động đều → khỏe hơn, giảm nguy cơ do ít vận động.'], ['Vai trò 2: gắn kết', 'Đội nhóm nối người khác tuổi, khác hoàn cảnh; người trẻ có nơi an toàn.'], ['Vai trò 3: việc làm', 'Huấn luyện viên, nhân viên sân bãi, người tổ chức.'], ['Điều kiện', 'Sân bãi phải rẻ, an toàn, ai cũng vào được; thể thao không tự giải quyết mọi vấn đề.']]
  };
  O.D6 = {
    note: '"The most important" là so sánh nhất. Phải so trí thông minh với phẩm chất khác, không chỉ khen nó.',
    pos: 'Đồng ý một phần. Trí thông minh là thiết yếu, nhưng không hơn chính trực và giao tiếp trong mọi vai trò.',
    b1: [['Nhượng bộ', 'Phân tích tốt → so chi phí, thấy rủi ro sớm, không quyết định theo phỏng đoán.'], ['Ví dụ', 'Giám đốc bệnh viện cân nhu cầu bệnh nhân, nhân sự và ngân sách trước khi đổi một dịch vụ.'], ['Giới hạn', 'Thông minh không bảo đảm dùng quyết định một cách có đạo đức.']],
    b2: [['Phản biện 1: chính trực', 'Lãnh đạo giỏi mà giấu thông tin, giành công → mất niềm tin, giảm hợp tác.'], ['Phản biện 2: giao tiếp', 'Kế hoạch hay vẫn hỏng nếu nhân viên không hiểu việc hoặc không dám nói.'], ['Ví dụ', 'Khi thay đổi nơi làm việc: giải thích lý do, lắng nghe, trả lời thật.'], ['Chốt', 'Phẩm chất quan trọng nhất tùy tình huống; chỉ thông minh thì chưa đủ.']]
  };
  O.D13 = {
    note: '"As important as" là so sánh ngang bằng. Cần nói vai trò của cả hai, rồi mới kết luận.',
    pos: 'Phần lớn đồng ý. Bằng cấp cho thấy bạn biết gì, kỹ năng xã hội giúp bạn dùng điều đó với người khác.',
    b1: [['Vai trò của bằng cấp', 'Nghề chuyên môn cần chuẩn chính thức; giao tiếp giỏi không thay được bằng y hay kỹ thuật.'], ['Ví dụ', 'Bằng y khoa cho thấy bác sĩ đã qua đào tạo khắt khe.'], ['Giới hạn', 'Chứng chỉ không cho thấy mọi phẩm chất → không nên chỉ tuyển theo bằng.']],
    b2: [['Vai trò của kỹ năng xã hội', 'Giải thích rõ, nghe phản hồi, hợp tác → tránh hiểu lầm, xử lý việc trước khi nó lớn.'], ['Ví dụ', 'Y tá phải biết quy trình, nhưng cũng phải giải thích cho bệnh nhân và phối hợp với đồng nghiệp.'], ['Chốt', 'Kỹ năng xã hội bổ sung cho kiến thức, không thay thế.']]
  };
  O.D14 = {
    note: 'Hai câu hỏi: có ích thế nào, và khuyến khích ra sao. Giải pháp phải khớp với khó khăn của người lớn tuổi.',
    pos: 'Có ích vì giữ liên lạc và làm việc thường ngày. Khuyến khích bằng dạy thực hành, thiết kế rõ và hỗ trợ đáng tin.',
    b1: [['Lợi ích 1: liên lạc', 'Gọi video, nhắn tin → gần con cháu dù ở xa.'], ['Lợi ích 2: việc hằng ngày', 'Đặt lịch khám, xem giờ xe buýt, giao dịch ngân hàng → đỡ đi lại, đỡ phụ thuộc.'], ['Điều kiện', 'Cần thiết bị hợp, mạng giá vừa phải và dịch vụ dễ hiểu.']],
    b2: [['Cách 1: dạy đúng việc họ cần', 'Lớp nhỏ ở thư viện: gọi video, đọc tin nhắn, đặt lịch; làm từng bước, chữ to, menu đơn giản.'], ['Cách 2: an toàn', 'Dạy nhận ra tin nhắn lừa đảo, giữ mật khẩu, kiểm tra yêu cầu chuyển tiền.'], ['Cách 3: hỗ trợ lâu dài', 'Người nhà và tình nguyện viên giúp tiếp; vẫn giữ kênh điện thoại và gặp trực tiếp.']]
  };
  O.F3 = {
    note: 'Đề hỏi "effects", không hỏi nguyên nhân. Mỗi giải pháp nên đáp lại một tác động đã nêu.',
    pos: 'Thiếu đầu tư làm người nông thôn khó đi làm, đi học, khám bệnh và khó bán hàng. Cần cải thiện cả xe chở khách lẫn đường ra chợ.',
    b1: [['Tác động 1: đi lại', 'Xe buýt thưa, đường xấu → lỡ khám, mất cả ngày đi đường, người trẻ khó học tiếp.'], ['Tác động 2: kinh tế', 'Nông sản tươi đến chậm.'], ['Ví dụ', 'Rau chờ lâu hoặc đi đường hỏng thì giảm chất lượng → nông dân giảm thu nhập.']],
    b2: [['Giải pháp cho đi lại', 'Xe nhỏ, tuyến chung, xe theo nhu cầu nối làng với trường, phòng khám; đường đi được mọi thời tiết và bảo trì đều.'], ['Giải pháp cho hàng hóa', 'Điểm thu gom và kho lạnh trước khi chở đi.'], ['Chia tiền thế nào', 'Theo dân số, khoảng cách tới dịch vụ và tình trạng đường, kèm kế hoạch bảo trì.']]
  };
  O.F1 = {
    note: 'Đừng coi truyền thống là một khối. Hãy tách truyền thống gắn kết với truyền thống trói buộc.',
    pos: 'Giữ những tập quán gắn kết, nhưng người trẻ được từ chối những gì hạn chế bất công việc học, nghề và quan hệ của họ.',
    b1: [['Phía theo truyền thống', 'Ngôn ngữ, lễ hội, chăm người già → nối các thế hệ, dạy trách nhiệm, có chỗ dựa.'], ['Ví dụ', 'Lễ hội gia đình đưa họ hàng lại gần và giữ những câu chuyện dễ bị quên.'], ['Điều kiện', 'Tham gia tự nguyện thì vẫn phát triển được bản sắc riêng.']],
    b2: [['Phản biện', 'Lâu đời không có nghĩa là đáng theo: ép chọn nghề, ép kết hôn, bất bình đẳng giới.'], ['Ví dụ', 'Sinh viên nên được chọn ngành theo sở thích và năng lực, dù người thân muốn khác.'], ['Cân bằng', 'Giữ ngôn ngữ, lễ hội, sự quan tâm; xét lại tập quán xung đột với quyền cá nhân.']]
  };
  O.D1 = {
    note: 'Hai phía đều đúng ở một số ngành. Ý kiến riêng phải cân: bên nào ảnh hưởng rộng hơn?',
    pos: 'Nhìn chung là mối đe dọa: chi phí lan rộng nhiều ngành, còn cơ hội chỉ tập trung ở ngành đủ vốn đầu tư.',
    b1: [['Tác hại 1: sản xuất và vận chuyển', 'Hạn, lũ → mất mùa; đường, cảng, kho hỏng → giao chậm, đứt chuỗi cung ứng.'], ['Tác hại 2: chi phí', 'Bồi thường tăng → phí bảo hiểm tăng cho cả hộ gia đình và doanh nghiệp.'], ['Ví dụ', 'Khu du lịch biển mất khách khi bãi bị xói mòn hoặc bão làm hỏng cơ sở.']],
    b2: [['Phía thấy cơ hội', 'Nhu cầu mới: điện mặt trời, gió, nhà tiết kiệm năng lượng, chống lũ, dữ liệu khí hậu.'], ['Ví dụ', 'Công ty xây dựng biết làm nhà chống nóng có thêm hợp đồng.'], ['Phản biện', 'Cần vốn, tay nghề, chính sách → doanh nghiệp nhỏ khó vào; ngành này tăng không bù được cho nông nghiệp, du lịch, vận tải.']]
  };
  O.D11 = {
    note: 'Nguyên nhân và giải pháp phải đi thành cặp. Tránh giải pháp chung chung kiểu "nâng cao nhận thức".',
    pos: 'Nguyên nhân chính là mất môi trường sống và khai thác không bền vững. Phải bảo vệ khu tự nhiên và kiểm soát cách dùng đất, động vật.',
    b1: [['Nguyên nhân 1', 'Phá rừng, đất ngập nước để làm nông, làm đường → hết chỗ ăn, sinh sản; khu bị chia nhỏ thì khó duy trì đàn.'], ['Nguyên nhân 2', 'Săn trộm, đánh bắt và thu hái nhanh hơn tốc độ phục hồi.'], ['Áp lực thêm', 'Ô nhiễm và khí hậu; các nguyên nhân cộng dồn nên bớt một cái vẫn khó hồi phục.']],
    b2: [['Giải pháp cho nguyên nhân 1', 'Bảo vệ nơi sống quan trọng, làm hành lang nối các khu bị chia cắt, quy hoạch đất.'], ['Giải pháp cho nguyên nhân 2', 'Thực thi luật săn bắt và hỗ trợ sinh kế khác cho dân sống nhờ rừng, biển.'], ['Giải pháp cho ô nhiễm', 'Xử lý tại nguồn.'], ['Ví dụ', 'Phục hồi sông cần cả nước sạch lẫn cây ven bờ; chỉ trồng cây thì nước bẩn vẫn chảy về.']]
  };
  O.D19 = {
    note: 'Đây là bài chia ngân sách. Tránh "bỏ hẳn nghệ thuật"; hãy nói thứ tự ưu tiên và tỷ lệ.',
    pos: 'Y tế và giáo dục nhận phần lớn hơn, nhưng nghệ thuật vẫn được hỗ trợ tương xứng.',
    b1: [['Vì sao ưu tiên y tế, giáo dục', 'Cứu mạng sống, tạo cơ hội; thiếu tiền thì nhà nghèo chịu thiệt trước.'], ['Ví dụ', 'Phòng khám nông thôn cần nhân viên và thiết bị cơ bản trước khi xây tòa nhà văn hóa mới.'], ['Giới hạn', 'Không có nghĩa là hủy mọi dự án nghệ thuật, chỉ là việc gấp làm trước.']],
    b2: [['Phản biện: nghệ thuật cũng có ích', 'Giữ lịch sử, giúp trẻ sáng tạo và giao tiếp, tạo nơi gặp gỡ.'], ['Ví dụ', 'Bảo tàng phối hợp với trường dạy lịch sử địa phương qua hiện vật.'], ['Điều kiện', 'Tài trợ minh bạch, tương xứng, ưu tiên dự án dễ tiếp cận và có giá trị rõ.']]
  };
  O.D9 = {
    note: 'Đề so trường học với chuyên nghiệp, không phải thể thao với nghệ thuật. Để ý "rather than".',
    pos: 'Phần lớn đồng ý. Ưu tiên trường học, chỉ hỗ trợ chọn lọc dự án chuyên nghiệp có giá trị công rõ và không tự nuôi được.',
    b1: [['Lý do ưu tiên trường học', 'Phòng tập, phòng nhạc ở trường → mọi trẻ đều dùng được, không tùy thu nhập gia đình.'], ['Cơ chế', 'Câu lạc bộ tư đắt → trẻ nhà nghèo không có dịp thử sở thích.'], ['Ví dụ', 'Trường cho mượn nhạc cụ và có buổi tập có người hướng dẫn, khỏi phải trả lớp tư.']],
    b2: [['Phía chuyên nghiệp', 'Biểu diễn chất lượng cao, giữ tác phẩm văn hóa; đội lớn có vé và tài trợ, nhóm nhỏ thì không.'], ['Ví dụ', 'Dàn nhạc cộng đồng dạy ở trường và giữ nhạc vùng miền, dù tiền vé không đủ.'], ['Điều kiện', 'Xét từng dự án: lợi ích công rõ, ngân sách minh bạch; không trợ cấp vô hạn cho đội thương mại.']]
  };
  O.D20 = {
    note: 'Hai câu hỏi: vì sao, và tốt hay xấu. Tránh nói giới nào "tự nhiên" hợp chăm con hơn.',
    pos: 'Do thu nhập, chi phí giữ trẻ và quan niệm thay đổi. Tích cực khi hai người tự nguyện chọn và được hỗ trợ công bằng.',
    b1: [['Nguyên nhân 1: tiền', 'So lương với chi phí giữ trẻ → người lương thấp hoặc việc kém ổn định hơn ở nhà.'], ['Nguyên nhân 2: quan niệm và chính sách', 'Cha chăm con được chấp nhận hơn; có giờ linh hoạt, nghỉ phép cha mẹ.'], ['Ví dụ', 'Việc của cha dễ tạm dừng, còn mẹ có vị trí ổn định khó bỏ.']],
    b2: [['Mặt tích cực', 'Con có cha mẹ ở bên, người đi làm giữ được sự nghiệp, cha gần con hơn và định kiến giới giảm.'], ['Mặt trái', 'Người ở nhà mất thu nhập, cơ hội thăng tiến và lương hưu; điều này đúng cho cả mẹ lẫn cha.'], ['Giải pháp', 'Lên kế hoạch quay lại làm việc, giữ trẻ giá hợp lý, nghỉ phép cho cả hai.']]
  };

  /* Thì chính của Task 1. Không ghi thì là quá khứ đơn. */
  const T = {}, set = (ids, t) => ids.forEach(n => { T['T1-' + String(n).padStart(2, '0')] = t; });
  set([1, 2, 3, 4, 5, 6], 'Hiện tại đơn, xen chủ động và bị động, vì đây là quy trình luôn đúng.');
  set([11, 12, 56, 60, 82], 'Hiện tại đơn, vì hình mô tả tình trạng chung, không gắn với mốc đã qua.');
  set([8, 13], 'Quá khứ đơn cho hình cũ; hiện tại đơn hoặc hiện tại hoàn thành cho hình "nay" (has been built, has expanded).');
  set([28, 33], 'Quá khứ đơn cho năm đã qua; is projected to hoặc will cho số dự báo.');
  set([21, 29, 31, 32, 37, 38, 39, 40, 46, 49, 50, 52, 67, 72, 78], 'Quá khứ đơn, như bài mẫu. Hình không ghi năm thì hiện tại đơn cũng được, miễn giữ một thì từ đầu đến cuối.');
  (window.DATA = window.DATA || {}).outline = { T2: O, tense: id => T[id] || 'Quá khứ đơn, vì mọi mốc trong hình đã qua.' };
})();
