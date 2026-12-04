import type { QuizQuestion } from './quizTypes';

export const DEFAULT_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question:
      'Trong quá trình xử lí nước sinh hoạt, mục đích quan trọng nhất của việc sử dụng chất keo tụ là gì?',
    options: [
      'Tiêu diệt toàn bộ vi sinh vật có trong nước.',
      'Làm giảm khả năng tồn tại phân tán của các hạt keo, giúp chúng kết tụ thành bông cặn và dễ lắng.',
      'Làm tăng hàm lượng oxygen hòa tan trong nước.',
      'Chuyển các chất hữu cơ thành chất vô cơ.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q2',
    question:
      'Khi phèn nhôm được hòa tan vào nước, ion Al³⁺ xảy ra quá trình thủy phân. Sản phẩm nào đóng vai trò quan trọng trong việc hấp phụ các chất lơ lửng?',
    options: ['Al₂O₃.', 'Al(OH)₃.', 'AlCl₃.', 'Al₂(SO₄)₃.'],
    correctIndex: 1,
  },
  {
    id: 'q3',
    question:
      'Cho phương trình: Al³⁺ + 3H₂O ⇌ Al(OH)₃ + 3H⁺. Nhận xét nào sau đây đúng về phản ứng trên?',
    options: [
      'Quá trình thủy phân tạo ra OH⁻ nên làm tăng pH nước.',
      'Quá trình thủy phân tạo ra H⁺ nên có thể làm giảm pH nước.',
      'Quá trình thủy phân tạo ra khí hydrogen.',
      'Quá trình thủy phân không làm thay đổi môi trường nước.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q4',
    question: 'Vì sao kết tủa Al(OH)₃ có khả năng làm trong nước?',
    options: [
      'Vì Al(OH)₃ tan hoàn toàn trong nước và phân hủy chất bẩn.',
      'Vì Al(OH)₃ có dạng keo, diện tích bề mặt lớn, có khả năng hấp phụ các chất lơ lửng.',
      'Vì Al(OH)₃ có tính acid mạnh.',
      'Vì Al(OH)₃ làm tăng nhiệt độ của nước.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q5',
    question:
      'Hai loại phèn nhôm thường được sử dụng trong xử lí nước là ammonium aluminum sulfate và potassium aluminum sulfate. Công thức nào sau đây tương ứng với hai loại phèn này?',
    options: [
      '(NH₄)₂SO₄·Al₂(SO₄)₃·24H₂O và K₂SO₄·Al₂(SO₄)₃·24H₂O.',
      'NH₄Cl và KCl.',
      'NH₄NO₃ và KNO₃.',
      'NH₄OH và KOH.',
    ],
    correctIndex: 0,
  },
  {
    id: 'q6',
    question: 'Một nhược điểm của việc sử dụng phèn nhôm trong xử lí nước là gì?',
    options: [
      'Không có khả năng tạo kết tủa.',
      'Có thể làm tăng lượng NH₄⁺, SO₄²⁻ trong nước sau xử lí.',
      'Không thể hòa tan trong nước.',
      'Làm mất hoàn toàn khả năng lọc của cát.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q7',
    question: 'PAC được sử dụng phổ biến trong xử lí nước sinh hoạt vì đặc điểm nào sau đây?',
    options: [
      'Có khả năng keo tụ nhanh, khoảng 4–5 lần phèn nhôm và ít làm thay đổi pH nước.',
      'Có khả năng tiêu diệt mọi loại vi khuẩn mà không cần khử trùng.',
      'Không cần hòa tan hoặc phân tán khi sử dụng.',
      'Chỉ hoạt động trong môi trường acid mạnh.',
    ],
    correctIndex: 0,
  },
  {
    id: 'q8',
    question: 'Theo bảng hướng dẫn trong sách, khoảng pH hiệu quả của phèn chua và PAC lần lượt là:',
    options: [
      '5,0–9,0 và 6,5–7,5.',
      '6,5–7,5 và 5,0–9,0.',
      '2,0–5,0 và 9,0–12,0.',
      '7,5–10,0 và 2,0–4,0.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q9',
    question:
      'Theo bảng hướng dẫn sử dụng hóa chất keo tụ trong sách, lượng phèn chua và PAC dùng cho 1 m³ nước sinh hoạt lần lượt là:',
    options: [
      '1–10 g và 50–100 g.',
      '50–100 g và 1–10 g.',
      '100–200 g và 50–100 g.',
      '5–10 g và 10–20 g.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q10',
    question:
      'Khi cho phèn nhôm vào nước đục, sau đó khuấy đều và để yên, hiện tượng nào cho thấy quá trình keo tụ diễn ra?',
    options: [
      'Nước xuất hiện nhiều bọt khí và sủi mạnh.',
      'Các hạt cặn nhỏ liên kết thành bông cặn lớn và dần lắng xuống.',
      'Nước chuyển sang màu xanh.',
      'Các chất lơ lửng tan hoàn toàn trong nước.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q11',
    question: 'Lọc nước được hiểu chính xác nhất là quá trình nào sau đây?',
    options: [
      'Tách các cặn lơ lửng khỏi nước bằng cách cho nước đi qua vật liệu lọc.',
      'Dùng hóa chất làm thay đổi hoàn toàn thành phần nước.',
      'Dùng nhiệt độ cao để bay hơi nước.',
      'Chuyển toàn bộ chất bẩn thành khí.',
    ],
    correctIndex: 0,
  },
  {
    id: 'q12',
    question: 'Trong quá trình lọc nước, vai trò chính của cát là gì?',
    options: [
      'Tiêu diệt vi khuẩn bằng phản ứng oxi hóa.',
      'Giữ lại các cặn lơ lửng và một phần chất bẩn trong nước.',
      'Tạo ra oxygen hòa tan.',
      'Làm tăng độ kiềm của nước.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q13',
    question: 'Thành phần hóa học chính của cát thạch anh là chất nào?',
    options: ['CaCO₃.', 'SiO₂.', 'Al(OH)₃.', 'Na₂SO₄.'],
    correctIndex: 1,
  },
  {
    id: 'q14',
    question:
      'Tại sao than hoạt tính có khả năng hấp phụ màu, mùi và nhiều tạp chất trong nước?',
    options: [
      'Vì than hoạt tính có độ xốp và diện tích bề mặt riêng lớn.',
      'Vì than hoạt tính tan hoàn toàn trong nước.',
      'Vì than hoạt tính có khả năng tạo kết tủa với mọi chất tan.',
      'Vì than hoạt tính có tính acid rất mạnh.',
    ],
    correctIndex: 0,
  },
  {
    id: 'q15',
    question:
      'Trong hệ thống lọc nước, vật liệu nào có khả năng hấp phụ các tạp chất vô cơ, hữu cơ và góp phần khử màu, khử mùi?',
    options: ['Sỏi.', 'Cát vàng.', 'Than hoạt tính.', 'Đá cuội.'],
    correctIndex: 2,
  },
  {
    id: 'q16',
    question: 'Vai trò quan trọng của sỏi trong hệ thống lọc nước là gì?',
    options: [
      'Làm chất khử trùng chính.',
      'Đỡ các lớp vật liệu lọc và góp phần giữ lại một số cặn lơ lửng.',
      'Tạo ra chất keo tụ Al(OH)₃.',
      'Hấp phụ toàn bộ chất hữu cơ hòa tan.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q17',
    question:
      'Vì sao trong hệ thống lọc nước gia đình, người ta thường kết hợp nhiều loại vật liệu lọc thay vì chỉ sử dụng một loại?',
    options: [
      'Vì mỗi vật liệu có đặc tính và khả năng giữ lại hoặc hấp phụ các loại tạp chất khác nhau.',
      'Vì tất cả vật liệu lọc đều có cùng chức năng.',
      'Vì sử dụng nhiều vật liệu sẽ làm nước có màu đẹp hơn.',
      'Vì mỗi vật liệu đều có khả năng tiêu diệt vi khuẩn như nhau.',
    ],
    correctIndex: 0,
  },
  {
    id: 'q18',
    question: 'Nhận định nào sau đây đúng về cơ chế hoạt động của than hoạt tính?',
    options: [
      'Chủ yếu hấp phụ các chất trên bề mặt vật liệu.',
      'Chuyển tất cả tạp chất thành khí oxygen.',
      'Làm kết tủa toàn bộ muối khoáng hòa tan.',
      'Phân hủy nước thành hydrogen và oxygen.',
    ],
    correctIndex: 0,
  },
  {
    id: 'q19',
    question: 'Clorua vôi có công thức hóa học là:',
    options: ['CaCl₂.', 'CaOCl₂.', 'CaCO₃.', 'CaSO₄.'],
    correctIndex: 1,
  },
  {
    id: 'q20',
    question:
      'Khi hòa tan clorua vôi vào nước, ion nào tham gia phản ứng với nước để tạo thành HClO?',
    options: ['Ca²⁺.', 'Cl⁻.', 'ClO⁻.', 'SO₄²⁻.'],
    correctIndex: 2,
  },
  {
    id: 'q21',
    question:
      'Cho phương trình: ClO⁻ + H₂O ⇌ HClO + OH⁻. Chất nào được tạo thành và có khả năng oxi hóa mạnh, đóng vai trò quan trọng trong quá trình diệt khuẩn?',
    options: ['HCl.', 'HClO.', 'H₂O₂.', 'H₂SO₄.'],
    correctIndex: 1,
  },
  {
    id: 'q22',
    question: 'Cơ chế diệt khuẩn chủ yếu của HClO là gì?',
    options: [
      'Làm tăng độ đục của nước.',
      'Phá hủy màng tế bào và làm gián đoạn quá trình trao đổi chất của tế bào vi sinh vật.',
      'Làm giảm nhiệt độ nước.',
      'Tạo ra kết tủa muối calcium.',
    ],
    correctIndex: 1,
  },
  {
    id: 'q23',
    question: 'Chloramine-B thường được sản xuất và sử dụng dưới dạng nào?',
    options: ['Dung dịch khí.', 'Bột hoặc viên nén.', 'Chất khí hóa lỏng.', 'Kim loại rắn.'],
    correctIndex: 1,
  },
  {
    id: 'q24',
    question: 'Ozone có công thức phân tử là:',
    options: ['O.', 'O₂.', 'O₃.', 'H₂O₂.'],
    correctIndex: 2,
  },
  {
    id: 'q25',
    question:
      'Một học sinh nhận xét: “Nước sau khi lọc qua cát, sỏi và than hoạt tính đã trong nên chắc chắn có thể uống trực tiếp mà không cần khử khuẩn”. Đánh giá nào sau đây chính xác nhất?',
    options: [
      'Nhận xét đúng vì nước trong đồng nghĩa với nước sạch.',
      'Nhận xét sai vì lọc chủ yếu loại bỏ cặn và hấp phụ tạp chất, chưa bảo đảm tiêu diệt hết vi sinh vật gây bệnh.',
      'Nhận xét đúng vì than hoạt tính tiêu diệt toàn bộ vi khuẩn.',
      'Nhận xét sai vì cát và sỏi không có bất kỳ tác dụng lọc nào.',
    ],
    correctIndex: 1,
  },
];
