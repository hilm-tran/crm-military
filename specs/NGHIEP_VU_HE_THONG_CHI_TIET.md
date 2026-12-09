# Tài Liệu Nghiệp Vụ Hệ Thống Military Manager (Bản Chi Tiết)

## 1. Tổng quan
- Hệ thống quản lý nhân sự quân đội, tổ chức quân khu/đơn vị, luồng trình và nghiệp vụ giấy ra vào (yêu cầu ra ngoài) - ra/vào cổng bằng QR.
- Nền tảng kỹ thuật chính: Spring Boot (JWT stateless), DynamoDB, S3, triển khai trên AWS Lambda + API Gateway qua SAM.
- Toàn bộ API dùng base path `/api/...`, phản hồi theo chuẩn `BaseResponse`.

## 2. Đối tượng và vai trò
### 2.1 Vai trò tài khoản
- `ROLE_SYSTEM_ADMIN`: toàn quyền hệ thống.
- `ROLE_ADMIN_REGION`: quản lý theo phạm vi quân khu.
- `ROLE_ADMIN_UNIT`: quản lý theo phạm vi đơn vị.
- `ROLE_USER`: người dùng thường, phạm vi cá nhân.
- `ROLE_MODERATOR`: đã khai báo vai trò (gán khi đăng ký với `role: "mod"`), hiện chưa có nghiệp vụ nổi bật riêng. FE hiển thị nhãn "Kiểm soát viên".

> ⚠️ **YÊU CẦU BE ĐỊNH NGHĨA — 2 loại tài khoản & phân quyền menu (2026-07-21):**
> Hệ thống cần phân biệt **2 loại tài khoản**:
> 1. **Tài khoản quân nhân**: phân quyền theo cấp (SYSTEM_ADMIN / ADMIN_REGION / ADMIN_UNIT / USER).
> 2. **Tài khoản dùng để quét QR (trực ban tại cổng)**: chỉ thấy phần "Tổng quan" (Dashboard + Quét QR cổng).
>
> Hiện **chưa có role riêng** cho tài khoản quét. Đề nghị backend định nghĩa rõ (gợi ý `ROLE_SCANNER` hoặc `ROLE_GATE`, hoặc dùng lại `ROLE_MODERATOR` một cách tường minh) và **trả role này trong `user.roles[]` của API signin** để FE lọc menu. Quy tắc hiển thị menu chi tiết: xem [SYSTEM_SPEC.md](./SYSTEM_SPEC.md) → "Account Types & Sidebar Menu Visibility".

### 2.2 Đối tượng dữ liệu chính
- User
- Quân nhân (`MilitaryPersonnel`)
- Phương tiện (`Vehicle`) — 1:1 với quân nhân, bảng `military_vehicles` (bổ sung 2026-07-21, BE commit `7db938c9`)
- Quân khu (`MilitaryRegion`)
- Đơn vị (`MilitaryUnit`)
- Nhóm trình (`SubmissionGroup`)
- Luồng trình (`SubmissionFlow`)
- Cấu hình phê duyệt giấy ra vào (`LeaveApprovalConfig`)
- Giấy ra vào (`LeaveRequest`) — trên UI gọi là "giấy ra vào" / "giấy phép" (trước đây "đơn nghỉ phép")
- Lịch sử giấy ra vào theo round (`LeaveRequestHistory`)
- Log quét QR ra/vào (`QrScanLog`)

## 3. Xác thực và phân quyền
### 3.1 Đăng nhập
- API công khai: `POST /api/auth/signin`.
- Các API còn lại yêu cầu JWT Bearer token.

### 3.2 Đăng ký tài khoản (signup)
- API: `POST /api/auth/signup` (phải đăng nhập trước).
- Quy tắc theo vai trò:
- `ROLE_USER`: không có quyền tạo user.
- `ROLE_SYSTEM_ADMIN`: tạo được user ở mọi quân khu, mọi đơn vị.
- `ROLE_ADMIN_REGION`: chỉ tạo user trong quân khu của mình và đơn vị thuộc quân khu đó.
- `ROLE_ADMIN_UNIT`: chỉ tạo user trong đơn vị của mình.
- Khi signup sẽ tạo đồng thời:
- 1 bản ghi quân nhân mới.
- 1 user gắn 1-1 với quân nhân.

## 4. Nghiệp vụ quản lý tổ chức
### 4.1 Quân khu
- CRUD quân khu.
- Mã quân khu không được trùng.
- Hỗ trợ logo quân khu lưu trên S3.

### 4.2 Đơn vị
- CRUD đơn vị.
- Mã đơn vị không được trùng.
- Hỗ trợ logo đơn vị lưu trên S3.

### 4.3 Quân nhân
- CRUD quân nhân, có QR hệ thống tự sinh.
- `code` quân nhân sinh tự động theo công thức:
- `regionCode|unitCode|rankCode|positionCode|00001`.
- Số đuôi tăng dần theo cùng tổ hợp tiền tố.
- Mặc định API thêm/sửa quân nhân không nhận `code` và `qrCode` từ FE.
- Vì vậy toàn bộ QR của quân nhân là QR do hệ thống tự sinh.

### 4.4b Phương tiện (Vehicle) — bổ sung 2026-07-21
- Mỗi quân nhân có tối đa 1 phương tiện (quan hệ 1:1), lưu ở bảng `military_vehicles`.
- Trường: `vehicleType` (`CAR` Ô tô / `MOTORBIKE` Xe máy / `EV` Xe điện / `OTHER` Khác), `brand`, `model`, `licensePlate`, `imagePaths` (≤10 ảnh, upload trước với `category=vehicle`).
- API: `POST /api/vehicles?personnelId=`, `GET /api/vehicles` (keyword: biển số/hãng/dòng), `GET /api/vehicles/{id}`, `GET /api/vehicles/by-personnel/{personnelId}`, `PUT /api/vehicles/{id}`, `DELETE /api/vehicles/{id}/images?imagePath=`, `DELETE /api/vehicles/{id}`.
- Có thể tạo phương tiện cùng lúc khi signup qua object `militaryPersonnel.vehicle`.
- `MilitaryPersonnelResponse` đính kèm `vehicle` (nested, có thể null).
- Mã lỗi: `MIL00050`–`MIL00054` (không tìm thấy, ảnh không tồn tại / lưu / xóa thất bại, đã tồn tại phương tiện cho quân nhân).

### 4.4 Phân quyền truy cập quân nhân
- Quyền xem danh sách/chi tiết:
- `ROLE_SYSTEM_ADMIN`: xem toàn bộ.
- `ROLE_ADMIN_REGION`: xem toàn bộ quân nhân trong quân khu của mình.
- `ROLE_ADMIN_UNIT`: xem toàn bộ quân nhân trong đơn vị của mình.
- `ROLE_USER`: chỉ xem thông tin quân nhân gắn với chính user đó.
- Quyền tạo/xóa/sửa:
- `ROLE_USER`: không có quyền tạo, xóa; chỉ được sửa `imagePath` của chính mình.
- `ROLE_ADMIN_UNIT`: full quyền trong đơn vị.
- `ROLE_ADMIN_REGION`: full quyền trong quân khu.
- `ROLE_SYSTEM_ADMIN`: full quyền toàn hệ thống.

## 5. Nghiệp vụ nhóm trình và luồng trình
### 5.1 SubmissionGroup
- Quản lý nhóm trình và danh sách user trong nhóm.
- Nhóm đang được dùng trong flow thì không được xóa.

### 5.2 SubmissionFlow
- Quản lý luồng trình theo danh sách bước `orderNo`.
- Ràng buộc:
- `orderNo` bắt đầu từ 1 và liên tục.
- `groupId` trong flow phải tồn tại.
- Không trùng group trong cùng một flow.
- Có thêm trường `code` để phân biệt nghiệp vụ luồng trình.
- `code` không được trùng (so sánh không phân biệt hoa/thường).

### 5.3 Luồng giấy ra vào mặc định
- Khi xử lý nghiệp vụ giấy ra vào, hệ thống tìm flow mặc định theo:
- `SubmissionFlow.code = LEAVE` hoặc `SubmissionFlow.code = NGHI_PHEP`.
- Không còn lấy theo `name`.

## 6. Cấu hình phê duyệt giấy ra vào
### 6.1 Mục tiêu
- Cấu hình theo chức vụ có quyền duyệt:
- `militaryPosition` (`EMilitaryPosition`)
- `maxApprovalDays` (số ngày ra ngoài được phép duyệt; số ngày của giấy tính theo ngày lịch, ví dụ 08:00 thứ Hai → 17:00 thứ Ba = 2 ngày)
- `effectiveFrom`, `effectiveTo` (khoảng hiệu lực)
- `active` (cờ áp dụng)

### 6.2 Quy tắc dữ liệu
- `effectiveFrom <= effectiveTo`.
- Bộ `militaryPosition + effectiveFrom + effectiveTo` là unique.
- Với cùng `militaryPosition`, không cho phép khoảng hiệu lực chồng lấn:
- Không cho phép `effectiveFrom` mới nằm trong khoảng đã có.
- Không cho phép `effectiveTo` mới nằm trong khoảng đã có.
- Không cho phép khoảng mới bao trùm khoảng đã có.
- Nếu cấu hình còn trong thời gian hiệu lực nhưng tạm không dùng, chuyển `active` từ `true` sang `false`.

### 6.3 API chính
- CRUD: `/api/leave-approval-configs`.
- Bật/tắt áp dụng: `PATCH /api/leave-approval-configs/{id}/active`.
- Kiểm tra cấu hình áp dụng: `GET /api/leave-approval-configs/applicable`.

## 7. Nghiệp vụ giấy ra vào (yêu cầu ra ngoài)
### 7.1 Thông tin giấy ra vào
- Trường cốt lõi:
- `militaryPersonnelId`, `userId` người tạo.
- `createdAt`.
- `leaveFrom`, `leaveTo`: **thời gian** bắt đầu/kết thúc (cập nhật 2026-12-09: `LocalDateTime`, giờ Việt Nam, ISO `yyyy-MM-ddTHH:mm:ss`, lưu DynamoDB dạng chuỗi). Dữ liệu/request cũ chỉ có ngày vẫn được chấp nhận: ngày bắt đầu hiểu là `00:00:00`, ngày kết thúc hiểu là `23:59:59` của ngày đó. Bắt buộc `leaveFrom <= leaveTo` (FE yêu cầu kết thúc sau bắt đầu).
- `status` xử lý (`ELeaveRequestStatus`), nhãn trên FE:
  - `MO_YEU_CAU` — Đang bổ sung (mở sửa/bổ sung, chờ người tạo trình lại)
  - `TRINH` — Đã trình
  - `CHUA_XU_LY` — Chờ xử lý
  - `DA_TIEP_NHAN` — Đã tiếp nhận
  - `DA_DUYET` — Đã duyệt
  - `TRA_VE` — Trả lại
- `currentRound` dạng `<major>.<bước>` (ví dụ `1.0002`); danh sách trên FE chỉ hiện phần nguyên (`1`), lịch sử xử lý giữ đầy đủ.
- `flowId`, `currentOrderNo`, `currentRound`, `currentAssignee`.
- `allowedOutCount`: số lần được phép ra (nhập khi tạo đơn).
- `usedOutCount`: số lần đã ra (khởi tạo trống/null).

### 7.2 Khởi tạo lịch sử round
- Khi tạo đơn:
- Sinh `round 1.0001`: giống thông tin đơn, thêm:
- `assignee` = username người tạo yêu cầu.
- `flowId` = flow giấy ra vào mặc định.
- `order` = vị trí người tạo trong flow.
- `status` = `TRINH`.
- `reason` = lý do người tạo nhập.
- Sinh luôn `round 1.0002`: bước tiếp theo trong flow, với:
- `assignee` = username của cấp duyệt kế tiếp.
- `order` = order kế tiếp.
- `status` = `CHUA_XU_LY`.
- `reason` để trống.

### 7.3 Duyệt đơn theo luồng
- Người ở round hiện tại vào danh sách duyệt và thao tác:
- Tiếp nhận (`accept`).
- Duyệt (`approve`) kèm lý do (nếu có).
- Trả lại (`return`, trạng thái `TRA_VE`) bắt buộc lý do.
- Trình tiếp (`submit-next`) lên cấp cao hơn khi cần.
- Trường hợp cấp hiện tại không đủ quyền duyệt theo cấu hình giấy ra vào thì dùng `submit-next`.

### 7.4 Xử lý khi trả lại hoặc cần bổ sung
- Nếu giấy bị trả lại (`TRA_VE`):
- Người tạo sửa (`edit`, trạng thái chuyển `MO_YEU_CAU`) và trình lại (`resubmit`), đi lại luồng.
- Nếu giấy đã duyệt nhưng cần bổ sung:
- Người tạo bấm sửa đổi bổ sung (`supplement`).
- Tăng major round, ví dụ từ `1.xxxx` sang `2.0001`.
- Clone dữ liệu từ bước gần nhất, gán `assignee` về người yêu cầu, trạng thái mở yêu cầu (`MO_YEU_CAU`).
- `resubmit` chấp nhận trạng thái `TRA_VE` hoặc `MO_YEU_CAU`; FE hiện nút "Trình lại" cho cả hai.
- Sau khi trình, quy trình chạy lại như luồng chuẩn.

### 7.5 API kiểm tra quyền duyệt
- Có API kiểm tra user đăng nhập có quyền duyệt hay không theo cấu hình giấy ra vào hiện hành (`GET /api/leave-requests/approval-capability?leaveRequestId=`).
- FE (từ 2026-12-10) gọi API này cho từng giấy trong tab "Chờ tôi duyệt" (lần lượt, không song song): nếu `canApprove = false` thì ẩn nút "Duyệt", làm nổi "Trình tiếp" và hiện lý do (vượt hạn mức `requestedDays/maxApprovalDays` ngày hoặc thuộc thẩm quyền cấp trên). Nếu gọi lỗi thì vẫn hiện đủ nút; BE vẫn chặn khi duyệt vượt quyền.

## 8. Nghiệp vụ quét QR
### 8.1 Input quét
- API nhận payload data QR từ FE: `POST /api/qr-scan-logs/scan`.
- Có 2 dạng object:
- Quân nhân: object chứa dữ liệu `MilitaryPersonnel`.
- Người dân: object chứa `name`, `birthday`, `address`, `citizenId`, `issueDate`.
- Mỗi lần quét chỉ nhận 1 loại object.

### 8.2 Lưu log quét
- Mỗi lần quét lưu 1 bản ghi log gồm:
- Loại quét (quân nhân/người dân).
- Thời gian quét.
- Trạng thái xử lý.
- Payload dữ liệu đầu vào.
- Lý do kết quả (nếu bị từ chối).

### 8.3 Luồng người dân
- Sau khi quét, trạng thái mặc định: `DANG_XU_LY`.
- Chiều ra/vào (`direction`, cập nhật 2026-12-09): người dân mặc định ở bên ngoài nên lượt quét CCCD là xin **`VAO`**; nếu lượt đã được duyệt (`DONG_Y`) gần nhất của cùng `citizenId` là `VAO` thì lượt này là **`RA`**. Lượt đang chờ hoặc bị từ chối không làm đổi vị trí. FE hiện dải VÀO/RA và nút "Cho vào"/"Cho ra" theo chiều.
- Cần gọi API kết thúc luồng:
- Đồng ý -> cập nhật trạng thái `DONG_Y`.
- Từ chối -> cập nhật trạng thái `TU_CHOI`.

### 8.4 Luồng quân nhân
- Khi quét QR quân nhân, hệ thống kiểm tra điều kiện ra cổng:
- Quân nhân đang ở ngoài đơn vị (`presenceStatus = NGOAI_DON_VI`) → chiều `VAO`, luôn `DONG_Y`, cập nhật về `TRONG_DON_VI`.
- Ngược lại là chiều `RA`, cần có giấy ra vào hợp lệ của quân nhân.
- Trạng thái đơn/lịch sử duyệt ở mức `DA_DUYET`.
- Thời điểm hiện tại (giờ Việt Nam, đến từng giây) nằm trong `leaveFrom` đến `leaveTo`.
- Lấy lịch sử duyệt mới nhất theo `round` giảm dần.
- `usedOutCount < allowedOutCount`.
- Kết quả:
- Nếu đạt điều kiện -> `DONG_Y`, đồng thời `usedOutCount = usedOutCount + 1`.
- Nếu không đạt -> `TU_CHOI`, lý do: không có quyền ra.

## 8b. Thống kê dashboard (bổ sung 2026-12-09)
- `GET /api/dashboard/summary` → `totalPersonnel`, `inUnitCount`, `outUnitCount` (đếm theo `presenceStatus`).
- `GET /api/dashboard/gate-traffic?period=DAY|WEEK|MONTH|YEAR` (mặc định `MONTH`) → `period`, `from`, `to`, `totalOut`, `totalIn`, `items[]` gồm `unitCode`, `unitName`, `outCount`, `inCount`, sắp theo tổng lượt giảm dần.
- Chỉ tính lượt quét quân nhân đã được chấp thuận (`MILITARY` + `DONG_Y`); lượt bị từ chối và lượt quét CCCD không tính.
- Mốc kỳ tính theo giờ `Asia/Ho_Chi_Minh`, tuần bắt đầu từ thứ Hai.
- Phạm vi dữ liệu giống danh sách quân nhân: SYSTEM_ADMIN thấy tất cả, ADMIN_UNIT/USER chỉ thấy đơn vị của mình.

## 9. Quản lý file dùng chung
- Upload ảnh/logo:
- `POST /api/common/upload-image?category=personnel|region|unit`.
- Lấy ảnh/logo:
- `GET /api/common/images/{category}/{filename}`.
- File lưu trên S3 theo prefix cấu hình.

## 10. API dữ liệu combobox cho FE
- `GET /api/common/combobox/ranks`
- `GET /api/common/combobox/positions`
- `GET /api/common/combobox/regions`
- `GET /api/common/combobox/units?regionCode=...`
- Dữ liệu `regions/units` có áp dụng phạm vi theo role đăng nhập.

## 11. Mô hình lưu trữ dữ liệu (DynamoDB)
- `users`
- `roles`
- `military_regions`
- `military_units`
- `military_personnel`
- `military_vehicles`
- `submission_groups`
- `submission_flows`
- `leave_approval_configs`
- `leave_requests`
- `leave_request_histories`
- `qr_scan_logs`

## 12. Triển khai AWS
- Dùng AWS SAM với `template.yaml`.
- Lambda runtime `java17`, handler `com.military.StreamLambdaHandler::handleRequest`.
- IAM policy cấp quyền S3 và DynamoDB phù hợp các bảng nghiệp vụ.
- Cập nhật code thường ngày (không đổi hạ tầng): build jar rồi `aws lambda update-function-code --function-name military-manager-api --zip-file fileb://target/military-manager-0.0.1-SNAPSHOT-aws.jar` (region `ap-southeast-2`). Chi tiết: `DEPLOY_LAMBDA.md` / `docs/deployment.md`.
- Cold start ~7–8 giây (Spring Boot, 1024 MB, chưa bật SnapStart) — đã biết, tạm chấp nhận.

## 13. Đa ngôn ngữ thông báo
- Hệ thống dùng mã lỗi `MILxxxxx`.
- File thông điệp:
- `messages.properties`.
- `messages_vi.properties`.
- Số lượng key tiếng Việt đồng bộ với tiếng Anh.

## 14. Danh sách API theo module (tham chiếu nhanh)
### 14.1 Auth
- `POST /api/auth/signin`
- `POST /api/auth/signup`
- `POST /api/auth/signout`

### 14.2 Common
- `POST /api/common/upload-image?category=` (`personnel`/`region`/`unit`/`vehicle`)
- `GET /api/common/images/{category}/{filename}`
- `GET /api/common/combobox/*` (ranks, positions, units — FE không còn dùng `regions`)

### 14.3 Military
- `CRUD /api/military-regions`
- `CRUD /api/military-units`
- `CRUD /api/personnel`

### 14.3b Vehicle
- `POST /api/vehicles?personnelId=`
- `GET /api/vehicles` (page, size, keyword)
- `GET /api/vehicles/{id}`
- `GET /api/vehicles/by-personnel/{personnelId}`
- `PUT /api/vehicles/{id}`
- `DELETE /api/vehicles/{id}/images?imagePath=`
- `DELETE /api/vehicles/{id}`

### 14.4 Submission
- `CRUD /api/submission-groups`
- `POST/DELETE /api/submission-groups/{id}/users`
- `CRUD /api/submission-flows`

### 14.5 Leave Approval Config
- `CRUD /api/leave-approval-configs`
- `PATCH /api/leave-approval-configs/{id}/active`
- `GET /api/leave-approval-configs/applicable`

### 14.6 Leave Request
- `POST /api/leave-requests`
- `GET /api/leave-requests/my`
- `GET /api/leave-requests/pending`
- `GET /api/leave-requests/{id}`
- `GET /api/leave-requests/{id}/histories`
- `POST /api/leave-requests/{id}/accept`
- `POST /api/leave-requests/{id}/approve`
- `POST /api/leave-requests/{id}/return`
- `PUT /api/leave-requests/{id}/edit`
- `POST /api/leave-requests/{id}/resubmit`
- `POST /api/leave-requests/{id}/supplement`
- `POST /api/leave-requests/{id}/submit-next`
- API kiểm tra quyền duyệt của user đăng nhập.

### 14.7 QR Scan
- `POST /api/qr-scan-logs/scan`
- `POST /api/qr-scan-logs/{id}/approve`
- `POST /api/qr-scan-logs/{id}/reject`
- `GET /api/qr-scan-logs/{id}`
- `GET /api/qr-scan-logs` (danh sách, lọc `scanType`/`status`/`direction`, phân trang)

### 14.8 Dashboard
- `GET /api/dashboard/summary`
- `GET /api/dashboard/gate-traffic?period=DAY|WEEK|MONTH|YEAR`
