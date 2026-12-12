# MASTER PROMPT: TẠO TRANG WEB LÀM BÀI THI & QUẢN LÝ HỌC TẬP GIỐNG HỆT 100% AZOTA (AZOTA.VN CLONE)

> Prompt hoàn chỉnh dưới đây mô tả chi tiết **100% các chức năng miễn phí** của nền tảng **Azota (`azota.vn`)** (bỏ qua các luồng thanh toán/mua VIP trả phí), đã được đối chiếu trực tiếp từ giao diện thực tế trên `azota.vn`.

---

## PROMPT HOÀN CHỈNH

```text
Hãy đóng vai một Senior Full-Stack Architect & UI/UX Designer. Hãy xây dựng hoàn chỉnh một nền tảng web làm bài thi, giao bài tập và quản lý lớp học trực tuyến giống hệt 100% cấu trúc, luồng nghiệp vụ, từ ngữ tiếng Việt và ngôn ngữ thiết kế của **Azota (azota.vn)** (bỏ qua các luồng thanh toán trả phí).

### 1. KIẾN TRÚC & CÔNG NGHỆ
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + React Router + Lucide Icons + KaTeX (`$...$` và `$$...$$`) + Recharts + `qrcode.react` + `xlsx`.
- **Backend**: Node.js + Express + TypeScript + SQLite + JWT + `bcryptjs` + `multer` + `mammoth` (bóc tách `.docx`).
- **Font chữ**: `Be Vietnam Pro` / `Inter`.

### 2. HỆ THỐNG MÀU SẮC, SHELL & `Bảng màu` CHUẨN AZOTA
- **Màu chủ đạo**: `#1e3faf` (`Mực xanh` mặc định), nền Canvas `#f4f6fb`, Card `#ffffff`, Viền `#eaecf0`/`#d0d5dd`, Thành công `#067647`/`#ecfdf3`, Quá hạn/Cảnh báo `#d92d20`/`#fef3f2`.
- **Sidebar Desktop & Bottom Pill Mobile**:
  - Học sinh: `Trang chủ`, `Được giao` (badge số bài chưa làm), `Khóa học`, `Bảng tin`, nút `Bảng màu` ở đáy.
  - Giáo viên: `Màn hình chính`, `Đề thi`, `Bài tập`, `Quản lý lớp`, `Ngân hàng câu hỏi`, `Thống kê`, `Bảng tin`.
- **Hộp thoại `Bảng màu` (Theme Customizer)**:
  - 8 bảng màu: `Mực xanh`, `Biển đêm`, `Rừng thông`, `Hồ thu`, `Rượu vang`, `Mận chín`, `Cà phê`, `Than chì`.
  - `Chế độ hiển thị`: `Sáng`, `Tối`, `Hệ thống`.
  - `Độ đậm viền` (`Nhẹ`/`Vừa`/`Đậm`), `Cỡ chữ` (`Nhỏ`/`Vừa`/`Lớn`), `Độ rõ chữ` (`Thường`/`Rõ`), `Độ rộng nội dung` (`Vừa khung`/`Toàn màn`), công tắc `Giao diện dịp lễ, Tết`.
- **Header toàn cục**: Nút `Quay lại`, thanh tìm kiếm `Ctrl + K` (Modal tìm kiếm 3 tab: `Đề thi`, `Giáo viên`, `Khóa học` + gợi ý + tìm gần đây), đổi ngôn ngữ `VI / EN`, chuông `Thông báo` (popover + trang `/student/notifications` lọc theo `Tất cả`, `Bài được giao`, `Bảng tin`, `Điểm số`, `Chỉ chưa đọc`, `Đọc tất cả`), và menu tài khoản có nút chuyển vai trò `Học sinh ↔ Giáo viên`.

### 3. CƠ SỞ DỮ LIỆU (14 BẢNG)
1. `users` (hồ sơ mở rộng: `username`, `dob`, `gender`, `school`, `phone`, `parent_phone`, `date_format`, `privacy_accepted_at`).
2. `classes`, `class_members`.
3. `question_bank`, `exams`, `exam_questions`.
4. `exam_submissions` (lưu thêm `answer_history_json` lịch sử chọn/đổi đáp án theo thời gian, `question_order_json`, `violation_logs_json`, `essay_grades_json`).
5. `homeworks`, `homework_submissions`.
6. `announcements` (phân loại `announcement` Thông báo & `qa` Hỏi đáp).
7. `notifications`, `archived_assignments`, `hidden_teachers`, `calendar_events` (`theory` Live lý thuyết & `review` Live chữa đề).

### 4. PHÂN HỆ HỌC SINH (`/student/*`)
1. **Trang chủ (`/student/home`)**: Lời chào theo dịp lễ (`Giáng sinh an lành...`), thẻ `Cần làm` + `Xem tất cả`, banner `Tự học thôi! Tạo khoá ôn tập riêng cho bạn trong 30 giây`, `Lối tắt` (`Nhập mã đề`, `Luyện tập`, `Bảng điểm`, `Vào lớp học`), cột phải gồm game mini `IQ Quiz` và cảnh báo bài quá hạn.
2. **Được giao (`/student/assignments`)**:
   - Tabs trạng thái: `Tất cả`, `Hôm nay`, `Quá hạn`, `Cần làm`, `Đã xong`.
   - Dialog `Chọn lớp` (có ô tìm tên lớp), Dialog `Bộ lọc` (Loại `Tất cả`/`Đề thi`/`Bài tập` + danh sách Môn học + `Đặt lại`), nút `Đã lưu trữ, X bài` (xem & khôi phục).
   - Bảng gộp Đề thi & Bài tập **nhóm theo ngày giao** (`Ngày giao hôm nay · X bài`, `Ngày giao dd/mm · X bài`), menu 3 chấm `Tùy chọn` -> `Lưu trữ bài`, nút `Xem thêm bài cũ hơn`.
3. **Khóa học & Tự luyện (`/student/courses`)**:
   - Tabs `Đang học`, `Đã học xong`, `Tự luyện`.
   - Quy trình `Tự luyện` 2 bước theo SGK: Bước 1 chọn Khối (`Khối 1`–`Khối 12`) và 11 môn học; Bước 2 chọn danh sách bài học (`Chọn tất cả` hoặc từng bài SGK) → `Tạo đề ngay`.
4. **Bảng tin (`/student/feed`)**:
   - Danh sách cộng đồng giáo viên (số học viên, nút `Ẩn` / xem `Đã ẩn` để `Hiện lại`).
   - Chi tiết cộng đồng giáo viên: bộ lọc `Tất cả`, `Thông báo`, `Hỏi đáp` (học sinh gửi câu hỏi thảo luận), và **`Lịch sự kiện`** dạng lưới lịch tháng (`T2`–`CN`, phân biệt `Live lý thuyết` / `Live chữa đề`).
5. **Thông báo (`/student/notifications`)**: Chia nhóm `Hôm nay` / `Trước đó`, lọc theo loại và `Chỉ chưa đọc`.
6. **Hồ sơ & Cài đặt (`/student/profile`)**:
   - `Tổng quan`: `Sao chép ID`, `Xem X lớp`, 3 thẻ KPI (`Bài đã nộp`, `Câu trả lời đúng %`, `Khóa học`), nút `Trở thành giáo viên`.
   - `Bảng điểm`, `Thông tin tài khoản` (đầy đủ họ tên, username, ngày sinh, giới tính, trường, email, SĐT, SĐT phụ huynh), `Đổi mật khẩu`, `QR đăng nhập` (mã QR + đếm ngược 600s + làm mới), `Đơn vị đo` (`dd/mm/yyyy` / `mm/dd/yyyy`), `Quyền riêng tư`.

### 5. PHÂN HỆ GIÁO VIÊN (`/teacher/*`)
- Màn hình chính, Quản lý Đề thi (Word/Text Parser thông minh, PDF + Phiếu tô, Ma trận Ngân hàng, cấu hình chống gian lận, QR chia sẻ), Thống kê kết quả (Biểu đồ phổ điểm Recharts, xuất Excel `.xlsx`, chấm tự luận), Bài tập & Chấm bài, Quản lý lớp (mã lớp + nhập hàng loạt), Ngân hàng câu hỏi, Thống kê tổng hợp, Bảng tin & Lịch sự kiện.

### 6. PHÒNG THI & XEM LẠI BÀI LÀM (`/exam/:code`, `/exam/result/:submissionId`)
- **Phòng chờ (Lobby)**: Mã QR chia sẻ, đầy đủ thông số (`Thời gian làm bài`, `Số lượng câu hỏi`, `Loại đề`, `Tổng lượt đã làm của đề`, `Số lượt làm đề của bạn`), nút `Bắt đầu làm bài` & `Xem lịch sử làm bài`.
- **Phòng thi**: Đếm ngược thời gian, tự động lưu bài, ghi lịch sử từng lần chọn đáp án, chống gian lận (chuyển tab / mất focus / chuột phải / copy), chế độ Chuẩn (KaTeX) và Chia đôi màn hình PDF + Phiếu tô, bảng câu hỏi Navigator đánh dấu xem lại.
- **Xem kết quả & Chữa bài**: Sidebar trái thu gọn được (`Điểm`, `Thông tin chi tiết`, `Chi tiết theo phần`, nút `Xem chi tiết quá trình làm bài` mở bảng lịch sử chọn đáp án, nút `Copy link gửi giáo viên`), bộ lọc câu hỏi (`Đúng & sai` → `Chỉ câu đúng` → `Chỉ câu sai`) và nút chuyển `Đề gốc` ↔ `Đề đảo`.
```
