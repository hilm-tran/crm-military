# Military Manager - API Integration Specification

**Version:** 2.2  
**Last Updated:** 2026-07-21  
**Swagger:** https://xgour62062.execute-api.ap-southeast-2.amazonaws.com/swagger-ui/index.html

---

## API Client Configuration

### Base Setup

```typescript
// lib/api-client.ts
const BASE_API = process.env.NEXT_PUBLIC_BASE_API;
```

### Response Format

All endpoints return:

```json
{
  "httpStatus": 200,
  "data": { ... },
  "path": ""
}
```

Paginated endpoints return:

```json
{
  "httpStatus": 200,
  "data": {
    "content": [ ... ],
    "pageable": { ... },
    "totalPages": 1,
    "totalElements": 7,
    "size": 10,
    "number": 0,
    "first": true,
    "last": true,
    "empty": false
  },
  "path": ""
}
```

### Request Headers

Every request sends `Accept-Language: vi` (set in `lib/api-client.ts`, and in `hooks/use-auth.ts` for signin/signout which use raw `fetch`) so the backend returns Vietnamese error messages.

All endpoints (except signin/signup) also require:

```
Authorization: Bearer {token}
Content-Type: application/json   (omitted for multipart/form-data uploads)
Accept-Language: vi
```

---

## Authentication APIs

### POST /api/auth/signin

**Purpose**: User login

**Request**:

```json
{
  "username": "string",
  "password": "string"
}
```

**Response**:

```json
{
  "httpStatus": 200,
  "data": {
    "token": "jwt-token",
    "type": "Bearer",
    "user": {
      "id": "string",
      "username": "string",
      "email": "string",
      "roles": ["ROLE_SYSTEM_ADMIN"]
    }
  }
}
```

---

### POST /api/auth/signup

**Purpose**: Create new user + military personnel

**Authorization**: `ROLE_ADMIN_UNIT`, `ROLE_ADMIN_REGION`, `ROLE_SYSTEM_ADMIN`

**Request**:

```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "role": ["ROLE_USER"],
  "militaryPersonnel": {
    "fullName": "string",
    "rankCode": "DAI_UY",
    "unitCode": "DV001",
    "positionCode": "TRUNG_DOI_TRUONG",
    "imagePath": "string (optional)",
    "vehicle": {
      "vehicleType": "CAR | MOTORBIKE | EV | OTHER",
      "brand": "string",
      "model": "string",
      "licensePlate": "string",
      "imagePaths": ["vehicle-image-1.jpg"]
    }
  }
}
```

> **Note**: `militaryPersonnel.vehicle` is optional. When present, the vehicle is created atomically together with the personnel (see [Vehicle APIs](#vehicle-apis)). The FE exposes this via a switch-gated section in the "Thêm quân nhân" modal.

---

### POST /api/auth/signout

**Purpose**: User logout

---

## Personnel APIs

### GET /api/personnel

**Purpose**: List military personnel (paginated)

**Query Parameters**: `page`, `size`, `keyword`

**Response** (paginated):

```json
{
  "id": 7732553894324217,
  "fullName": "Hoàng Ngọc Chiến",
  "regionCode": "QK2",
  "rankCode": "DAI_UY",
  "unitCode": "DV001",
  "positionCode": "TRUNG_DOI_TRUONG",
  "code": "DV001-DAI-UY-TRUNG-DOI-TRUONG-00001",
  "qrCode": "iVBORw0KGgo... (base64 PNG)",
  "qrSource": "SYSTEM",
  "imageUrl": "/api/common/images/personnel/xxx.jpg",
  "vehicle": {
    "id": 123,
    "personnelId": 7732553894324217,
    "vehicleType": "CAR",
    "brand": "Toyota",
    "model": "Vios",
    "licensePlate": "51A-12345",
    "imageUrls": ["/api/common/images/vehicle/xxx.jpg"]
  }
}
```

> **Note**: Every personnel list/detail row carries a nested `vehicle` object (`VehicleResponse | null`). The soldiers table reads it directly — no extra fetch needed to show a soldier's vehicle.

---

### POST /api/personnel

**Purpose**: Create military personnel

**Request**:

```json
{
  "fullName": "string (max 200)",
  "unitCode": "string (max 150)",
  "rankCode": "DAI_UY",
  "positionCode": "TRUNG_DOI_TRUONG",
  "regionCode": "string",
  "imagePath": "string"
}
```

---

### GET /api/personnel/{id}

**Purpose**: Get personnel details

---

### PUT /api/personnel/{id}

**Purpose**: Update personnel (`MilitaryPersonnelRequest`)

**Request**:

```json
{
  "fullName": "string (required)",
  "rankCode": "DAI_UY (required)",
  "unitCode": "DV001 (required)",
  "positionCode": "TRUNG_DOI_TRUONG (required)",
  "imagePath": "string (optional)"
}
```

> FE: `EditSoldierModal` (Sửa action on the soldiers table) → `useSoldier().updateSoldier`. Preserves the existing image by resending its filename unless a new one is uploaded.

---

### DELETE /api/personnel/{id}

**Purpose**: Delete personnel

---

## Region APIs

> ⚠️ **Not in current deployment (2026-07-21)**: The live Swagger (`/v3/api-docs`) exposes **no** `/api/military-regions` endpoints and no `/api/common/combobox/regions`. Regions are not managed by the FE. The section below is retained for reference only; `regionCode` still appears on units/personnel as a stored field.

### GET /api/military-regions

**Purpose**: List regions (paginated)

**Query Parameters**: `page`, `size`, `keyword`

**Response item**:

```json
{
  "id": 7732547877141113,
  "regionCode": "QK1",
  "regionName": "Quân khu 1",
  "establishedDate": "1945-10-16",
  "description": "Quân khu 1 là đơn vị quân sự...",
  "logoUrl": "/api/common/images/region/xxx.jpg"
}
```

---

### POST /api/military-regions

**Purpose**: Create region

**Request**:

```json
{
  "regionCode": "string (max 50)",
  "regionName": "string (max 200)",
  "establishedDate": "1945-10-16",
  "description": "string (max 1000)",
  "logoPath": "string (max 255)"
}
```

> **Note**: Request uses `logoPath`, response returns `logoUrl`

---

### GET /api/military-regions/{id}

**Purpose**: Get region details

---

### PUT /api/military-regions/{id}

**Purpose**: Update region

---

### DELETE /api/military-regions/{id}

**Purpose**: Delete region

---

## Unit APIs

### GET /api/military-units

**Purpose**: List units (paginated)

**Query Parameters**: `page`, `size`, `keyword`, `regionCode`

**Response item**:

```json
{
  "id": 7732553101674647,
  "regionCode": "QK2",
  "unitCode": "DV001",
  "unitName": "Đơn vị 1",
  "address": "So 1 Duong ABC, TP.HCM",
  "establishedDate": "1975-04-30",
  "description": "Don vi chu luc khu vuc phia Nam",
  "logoUrl": "/api/common/images/unit/xxx.jpg"
}
```

---

### POST /api/military-units

**Purpose**: Create unit

**Request**:

```json
{
  "regionCode": "string (max 50)",
  "unitCode": "string (max 50)",
  "unitName": "string (max 200)",
  "address": "string (max 500)",
  "establishedDate": "1975-04-30",
  "description": "string (max 1000)",
  "logoPath": "string (max 255)"
}
```

---

### GET /api/military-units/{id}

**Purpose**: Get unit details

---

### PUT /api/military-units/{id}

**Purpose**: Update unit

---

### DELETE /api/military-units/{id}

**Purpose**: Delete unit

---

## Vehicle APIs

> Feature added 2026-07-21 (BE commit `7db938c9`). A `Vehicle` is 1:1 with a `MilitaryPersonnel`. FE hook: `hooks/use-vehicle.ts`. Images are uploaded beforehand via `POST /api/common/upload-image?category=vehicle`, then referenced by filename in `imagePaths`.

### POST /api/vehicles?personnelId={id}

**Purpose**: Attach (create) a vehicle for a personnel

**Request** (`VehicleRequest`):

```json
{
  "vehicleType": "CAR | MOTORBIKE | EV | OTHER",
  "brand": "string (required, max 100)",
  "model": "string (required, max 100)",
  "licensePlate": "string (required, max 20)",
  "imagePaths": ["filename.jpg (max 10 items)"]
}
```

**Response** (`VehicleResponse`): adds `id`, `personnelId`, and `imageUrls` (server-relative paths under `/api/common/images/vehicle/{filename}`).

> **Errors**: `MIL00054` — a vehicle already exists for that personnel (1:1 constraint).

---

### GET /api/vehicles

**Purpose**: List vehicles (paginated)

**Query Parameters**: `page`, `size`, `keyword` (matches license plate / brand / model)

**Response item**: `VehicleResponse` (see above).

---

### GET /api/vehicles/{id}

**Purpose**: Get vehicle details

---

### GET /api/vehicles/by-personnel/{personnelId}

**Purpose**: Get a personnel's vehicle by owner id

> Returns `404 VEHICLE_NOT_FOUND` (`MIL00050`) if the personnel has no vehicle.

---

### PUT /api/vehicles/{id}

**Purpose**: Update a vehicle

**Request**: same as `VehicleRequest`. Does **not** accept `personnelId` reassignment.

---

### DELETE /api/vehicles/{id}/images?imagePath={filename}

**Purpose**: Delete a single vehicle image

> The FE `VehicleImagesUpload` calls this immediately when a saved image is removed while editing a persisted vehicle.

---

### DELETE /api/vehicles/{id}

**Purpose**: Delete a vehicle and all its images

---

> **Error codes** `MIL00050`–`MIL00054` (not found, image not found / save failed / delete failed, already-exists-for-personnel) surface through the generic `apiClient` error toast — no special-case handling on the FE.

---

## Submission Group APIs

### GET /api/submission-groups

**Purpose**: List submission groups (paginated)

**Response item**:

```json
{
  "id": 123,
  "name": "Nhóm duyệt đơn vị",
  "description": "Mô tả nhóm",
  "userIds": [1, 2, 3]
}
```

---

### POST /api/submission-groups

**Purpose**: Create group

**Request**:

```json
{
  "name": "string (max 255)",
  "description": "string (max 1000)"
}
```

---

### PUT /api/submission-groups/{id}

**Purpose**: Update group

---

### DELETE /api/submission-groups/{id}

**Purpose**: Delete group (fails if used in a flow)

---

### POST /api/submission-groups/{id}/users

**Purpose**: Add users to group

**Request** (`SubmissionGroupUsersRequest`):

```json
{
  "userIds": [1, 2, 3]
}
```

> `userIds` is a **required array of integers** (not a single `userId`). Verified against live Swagger `/v3/api-docs`.

---

### DELETE /api/submission-groups/{id}/users

**Purpose**: Remove users from group

**Request**: same `SubmissionGroupUsersRequest` — `{ "userIds": [1, 2, 3] }`

---

## Submission Flow APIs

### GET /api/submission-flows

**Purpose**: List flows (paginated)

**Response item**:

```json
{
  "id": 123,
  "code": "LEAVE",
  "name": "Luồng phê duyệt nghỉ phép",
  "description": "Mô tả luồng",
  "groups": [
    { "orderNo": 1, "groupId": 10 },
    { "orderNo": 2, "groupId": 20 }
  ]
}
```

> **Note**: Swagger uses `groups` (not `steps`) for flow steps

---

### POST /api/submission-flows

**Purpose**: Create flow

**Request**:

```json
{
  "code": "string (max 100, unique, case-insensitive)",
  "name": "string (max 255)",
  "description": "string (max 1000)",
  "groups": [
    { "orderNo": 1, "groupId": 10 },
    { "orderNo": 2, "groupId": 20 }
  ]
}
```

**Validation**: No duplicate groups, orderNo must be continuous from 1

---

### PUT /api/submission-flows/{id}

**Purpose**: Update flow

---

### DELETE /api/submission-flows/{id}

**Purpose**: Delete flow

---

## Leave Approval Config APIs

### GET /api/leave-approval-configs

**Purpose**: List approval configs

**Response item**:

```json
{
  "id": 123,
  "militaryPosition": "TRUNG_DOI_TRUONG",
  "militaryPositionName": "Trung đội trưởng",
  "maxApprovalDays": 5,
  "effectiveFrom": "2026-01-01",
  "effectiveTo": "2026-12-31",
  "active": true
}
```

---

### POST /api/leave-approval-configs

**Purpose**: Create config

**Request**:

```json
{
  "militaryPosition": "TRUNG_DOI_TRUONG",
  "maxApprovalDays": 5,
  "effectiveFrom": "2026-01-01",
  "effectiveTo": "2026-12-31",
  "active": true
}
```

---

### PUT /api/leave-approval-configs/{id}

**Purpose**: Update config

---

### DELETE /api/leave-approval-configs/{id}

**Purpose**: Delete config

---

### PATCH /api/leave-approval-configs/{id}/active

**Purpose**: Toggle active status (empty body)

---

### GET /api/leave-approval-configs/applicable

**Purpose**: Get configs applicable for current user by position & date

---

## Leave Request APIs

### POST /api/leave-requests

**Purpose**: Create leave request

**Request**:

```json
{
  "leaveFrom": "2026-05-01T08:00:00",
  "leaveTo": "2026-05-05T17:30:00",
  "reason": "string",
  "allowedOutCount": 3
}
```

> **Updated 2026-12-09 — giấy ra vào có giờ:phút:giây**: `leaveFrom`/`leaveTo` are `LocalDateTime` (Vietnam wall-clock time, ISO `yyyy-MM-ddTHH:mm:ss`, no zone). Legacy date-only values are still accepted (in requests and in stored data): a bare start date means `00:00:00`, a bare end date means `23:59:59` of that day. The QR exit check compares the current Vietnam time against `[leaveFrom, leaveTo]`; the approval limit (`maxApprovalDays`) still counts calendar days touched (Mon 08:00 → Tue 17:00 = 2 days).

**Response**:

```json
{
  "id": 123,
  "militaryPersonnelId": 456,
  "userId": 789,
  "createdAt": "2026-04-22T10:00:00",
  "leaveFrom": "2026-05-01T08:00:00",
  "leaveTo": "2026-05-05T17:30:00",
  "status": "MO_YEU_CAU | TRINH | CHUA_XU_LY | DA_TIEP_NHAN | DA_DUYET | TRA_VE",
  "flowId": 1,
  "currentOrderNo": 1,
  "currentRound": "1.0001",
  "currentAssignee": "username",
  "reason": "string",
  "allowedOutCount": 3,
  "usedOutCount": 0
}
```

> ✅ **Resolved 2026-08-04**: `LeaveRequestResponse` now includes a nested `militaryPersonnel` (full `MilitaryPersonnelResponse` with `fullName`, `vehicle`, …). The `/requests` "NHÂN SỰ" column shows the name via `personnelLabel(req)` — no extra fetch. Typed as `LeaveRequest.militaryPersonnel?: Soldier` in `hooks/use-leave-request.ts`.

---

### GET /api/leave-requests/my

**Purpose**: List user's own leave requests

---

### GET /api/leave-requests/pending

**Purpose**: List requests pending for current user's approval

**Frontend Usage**: Used by both `/requests` page (tab "Chờ tôi duyệt") and `/history` page (Lịch sử ra vào cổng)

---

### GET /api/leave-requests/{id}

**Purpose**: Get leave request details

---

### GET /api/leave-requests/{id}/histories

**Purpose**: Get approval history

**Response item**:

```json
{
  "id": 123,
  "round": "1.0001",
  "status": "MO_YEU_CAU | TRINH | CHUA_XU_LY | DA_TIEP_NHAN | DA_DUYET | TRA_VE",
  "assignee": "username",
  "order": 1,
  "reason": "string",
  "createdAt": "2026-04-22T10:00:00",
  "updatedAt": "2026-04-22T10:05:00"
}
```

---

### POST /api/leave-requests/{id}/accept

**Purpose**: Tiếp nhận đơn (accept for review). Empty body.

---

### POST /api/leave-requests/{id}/approve

**Purpose**: Duyệt đơn

**Request**:

```json
{
  "reason": "string (optional)"
}
```

---

### POST /api/leave-requests/{id}/return

**Purpose**: Trả về đơn

**Request**:

```json
{
  "reason": "string (required)"
}
```

---

### POST /api/leave-requests/{id}/submit-next

**Purpose**: Trình tiếp lên cấp trên. Empty body.

---

### PUT /api/leave-requests/{id}/edit

**Purpose**: Sửa giấy phép (khi đã bị trả lại — `TRA_VE` — hoặc đang bổ sung — `MO_YEU_CAU`). Sets status `MO_YEU_CAU`.

**Request**:

```json
{
  "leaveFrom": "date-time (yyyy-MM-ddTHH:mm:ss)",
  "leaveTo": "date-time (yyyy-MM-ddTHH:mm:ss)",
  "allowedOutCount": 3,
  "reason": "string"
}
```

---

### POST /api/leave-requests/{id}/resubmit

**Purpose**: Trình lại sau khi sửa (allowed from `TRA_VE` or `MO_YEU_CAU`; FE shows "Trình lại" for both). Empty body.

---

### POST /api/leave-requests/{id}/supplement

**Purpose**: Bổ sung giấy phép đã duyệt (mở vòng duyệt mới, status → `MO_YEU_CAU`)

**Request**:

```json
{
  "leaveFrom": "date-time (yyyy-MM-ddTHH:mm:ss)",
  "leaveTo": "date-time (yyyy-MM-ddTHH:mm:ss)",
  "allowedOutCount": 3,
  "reason": "string"
}
```

---

### GET /api/leave-requests/approval-capability

**Purpose**: Check user's approval authority (quyền duyệt)

**Query**: `leaveRequestId` (optional)

**Response** (`data`):

```json
{
  "canApprove": false,
  "leaveRequestId": 7967125444146863,
  "militaryPosition": "TRUNG_DOI_TRUONG",
  "maxApprovalDays": 7,
  "requestedDays": 36,
  "reason": "Yêu cầu thuộc thẩm quyền phê duyệt của cấp trên!"
}
```

`maxApprovalDays` is `null` when the position has no applicable approval config (then `canApprove` is `false`). Days are calendar days touched by the leave window.

> **FE usage (2026-12-10)**: the "Chờ tôi duyệt" tab calls this once per pending request, **sequentially** (parallel calls would cold-start several Lambdas). When `canApprove === false` the "Duyệt" button is hidden, "Trình tiếp" is emphasised and a hint is shown ("Vượt hạn mức duyệt (requested/max ngày) — cần trình cấp trên", or `reason` when there is no limit). If the call fails, all actions stay visible — the BE still rejects an approval over the limit (`MIL00045` / `MIL00043`).

---

### Leave request statuses (`ELeaveRequestStatus`) & FE labels

| Code | FE label |
|---|---|
| `MO_YEU_CAU` | Đang bổ sung |
| `TRINH` | Đã trình |
| `CHUA_XU_LY` | Chờ xử lý |
| `DA_TIEP_NHAN` | Đã tiếp nhận |
| `DA_DUYET` | Đã duyệt |
| `TRA_VE` | Trả lại |

`currentRound` is `"<major>.<step>"` (e.g. `"1.0002"`); the FE lists show only the major number (`1`), the history timeline keeps the full round.

---

## QR Scan APIs

> **Updated 2026-08-04**: BE added the list endpoint `GET /api/qr-scan-logs`, wrapped by `useQRScan().getQRScanLogs` and rendered by the `/history` page. The `/scan` page uses scan/approve/reject.

### GET /api/qr-scan-logs

**Purpose**: List scan logs (paginated)

**Query Parameters**: `scanType` (`MILITARY`|`CITIZEN`), `status` (`DANG_XU_LY`|`DONG_Y`|`TU_CHOI`), `direction` (`VAO`|`RA`), `page`, `size`

**Response**: paginated `QrScanLogResponse` (see scan response below).

---

### POST /api/qr-scan-logs/scan

**Purpose**: Process QR scan at gate. Used by the `/scan` page.

**Request**:

```json
{
  "militaryPersonnel": {
    "id": 123,
    "code": "DV001-DAI-UY-TRUNG-DOI-TRUONG-00001",
    "fullName": "Hoàng Ngọc Chiến",
    "regionCode": "QK2",
    "rankCode": "DAI_UY",
    "unitCode": "DV001",
    "positionCode": "TRUNG_DOI_TRUONG"
  }
}
```

Or for civilian:

```json
{
  "citizen": {
    "name": "Nguyễn Văn B",
    "birthday": "1990-01-01",
    "address": "123 ABC, TP.HCM",
    "citizenId": "012345678901",
    "issueDate": "2020-01-01"
  }
}
```

**Response**:

```json
{
  "id": 123,
  "scanType": "MILITARY | CITIZEN",
  "scannedAt": "2026-04-22T10:00:00",
  "status": "DONG_Y | TU_CHOI | DANG_XU_LY",
  "direction": "VAO | RA",
  "reason": "string",
  "militaryPersonnelId": 456,
  "militaryPersonnelCode": "DV001-DAI-UY-...",
  "militaryPersonnelFullName": "Hoàng Ngọc Chiến",
  "militaryPersonnelImageUrl": "/api/common/images/personnel/xxx.jpg",
  "militaryPersonnelVehicle": { "...": "VehicleResponse | null" },
  "citizenName": "string",
  "citizenBirthday": "date",
  "citizenAddress": "string",
  "citizenId": "string",
  "citizenIssueDate": "date",
  "leaveRequestId": 789,
  "approvedRoundNo": "1.0002"
}
```

**Direction (`direction`)**:
- `MILITARY`: `NGOAI_DON_VI` personnel → `VAO` (always allowed, `DONG_Y`); otherwise `RA`, allowed only with an approved leave whose `[leaveFrom, leaveTo]` contains the current Vietnam time.
- `CITIZEN` (CCCD, updated 2026-12-09): citizens are outside by default, so a scan is `VAO`; if the latest **approved** (`DONG_Y`) scan with the same `citizenId` was `VAO`, the scan is `RA`. Pending/rejected scans do not change where the citizen is. Status stays `DANG_XU_LY` until approve/reject. The `/scan` page shows a VÀO/RA banner and the approve button reads "Cho vào"/"Cho ra" by direction.

The `/scan` result also shows the military personnel's vehicle (type, brand/model, plate) and its photos from `militaryPersonnelVehicle.imageUrls` (resolved via `resolveImageUrl`).

---

### GET /api/qr-scan-logs/{id}

**Purpose**: Get scan log details

---

### POST /api/qr-scan-logs/{id}/approve

**Purpose**: Approve citizen entry. Empty body.

---

### POST /api/qr-scan-logs/{id}/reject

**Purpose**: Reject citizen entry

**Request**:

```json
{
  "reason": "string (optional)"
}
```

---

## Dashboard APIs

> **Added 2026-12-09.** Both endpoints use the same access scope as `GET /api/personnel` (SYSTEM_ADMIN: all; ADMIN_UNIT / USER: own unit). Used by `hooks/use-dashboard.ts` → `/dashboard`.

### GET /api/dashboard/summary

**Response**:

```json
{ "totalPersonnel": 120, "inUnitCount": 112, "outUnitCount": 8 }
```

Counts come from `MilitaryPersonnel.presenceStatus` (`TRONG_DON_VI` / `NGOAI_DON_VI`).

### GET /api/dashboard/gate-traffic?period=DAY|WEEK|MONTH|YEAR

**Purpose**: Approved military gate passes (`scanType=MILITARY`, `status=DONG_Y`) in the current period, grouped by unit. Period boundaries are in `Asia/Ho_Chi_Minh`; a week starts on Monday. Default `period=MONTH`.

**Response**:

```json
{
  "period": "MONTH",
  "from": "2026-11-30T17:00:00Z",
  "to": "2026-12-09T03:00:00Z",
  "totalOut": 42,
  "totalIn": 40,
  "items": [
    { "unitCode": "DV001", "unitName": "Tiểu đoàn 1", "outCount": 20, "inCount": 19 }
  ]
}
```

`items` is sorted by total traffic, descending. Rejected scans and citizen (CCCD) scans are not counted.

---

## Common/Upload APIs

### POST /api/common/upload-image?category={category}

**Purpose**: Upload image to S3. Single unified endpoint used for all image kinds.

**Query Parameter**: `category` — one of `personnel`, `region`, `unit`, `vehicle`

**Content-Type**: `multipart/form-data`

**Form field**: `multipartFile`

---

### GET /api/common/images/{category}/{filename}

**Purpose**: Retrieve image from S3

**URL examples**:

```
/api/common/images/personnel/xxx.jpg
/api/common/images/region/xxx.png
/api/common/images/unit/xxx.jpg
/api/common/images/vehicle/xxx.jpg
```

> **Note**: These paths are server-relative. Since the FE is a static export with no `/api/*` proxy, they must be prefixed with `NEXT_PUBLIC_BASE_API` to resolve — see `lib/image-url.ts`.

---

## Combobox APIs

All return `{ data: [{ code: string, name: string }] }`

### GET /api/common/combobox/ranks

Rank codes: `DAI_TUONG`, `THUONG_TUONG`, `TRUNG_TUONG`, `THIEU_TUONG`, `DAI_TA`, `THUONG_TA`, `TRUNG_TA`, `THIEU_TA`, `DAI_UY`, `THUONG_UY`, `TRUNG_UY`, `THIEU_UY`, etc.

### GET /api/common/combobox/positions

Position codes: `CHI_HUY_TRUONG`, `TRUNG_DOAN_TRUONG`, `TIEU_DOAN_TRUONG`, `DAI_DOI_TRUONG`, `TRUNG_DOI_TRUONG`, `TIEU_DOI_TRUONG`, etc.

### GET /api/common/combobox/regions

> ⚠️ Not in the live Swagger — this combobox endpoint does not exist in the current deployment and `use-combobox` no longer calls it.

### GET /api/common/combobox/units?regionCode=QK1

Returns units filtered by region and user role.

---

**Document End**
