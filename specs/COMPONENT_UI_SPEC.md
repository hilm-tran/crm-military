# Military Manager - Component & UI Specification

**Version:** 1.1  
**Last Updated:** 2026-07-21

---

## Component Architecture

### Component Hierarchy

```
App Root (layout.tsx)
├── AuthProvider
├── ThemeProvider (HeroUI)
└── Router (Next.js App Router)
    ├── (public)
    │   └── login/
    │       └── LoginPage
    │           ├── LoginForm
    │           └── [Unauthenticated]
    │
    └── (private)
        ├── Layout
        │   ├── Header
        │   ├── Sidebar
        │   └── Main Content Area
        │
        ├── dashboard/
        │   └── DashboardPage
        │       ├── StatsCard (x3)
        │       ├── ActivityChart
        │       └── RecentActivity
        │
        ├── soldiers/
        │   └── SoldiersPage
        │       ├── SearchInput
        │       ├── AddButton
        │       ├── SoldierTable
        │       │   ├── TableRow (Soldier)
        │       │   ├── QRCodeCell
        │       │   ├── NameCell
        │       │   └── ActionCell (Edit/Delete)
        │       ├── Pagination
        │       └── AddSoldierModal
        │           ├── Form
        │           ├── ImageUpload
        │           └── SubmitButton
        │
        ├── add-soldier/
        │   └── AddSoldierPage
        │       └── [Redirect to soldiers with modal]
        │
        ├── history/
        │   └── HistoryPage
        │       ├── DateRangeFilter
        │       ├── SearchInput
        │       ├── ScanLogTable
        │       │   ├── ScanLogRow
        │       │   └── StatusBadge
        │       └── Pagination
        │
        └── requests/
            └── RequestsPage
                ├── TabSwitcher (My / Pending / All)
                ├── LeaveRequestTable
                │   ├── LeaveRequestRow
                │   ├── StatusBadge
                │   └── ActionButtons
                │       ├── AcceptBtn
                │       ├── ApproveBtn
                │       ├── ReturnBtn
                │       └── SubmitNextBtn
                ├── RequestDetailModal
                │   ├── RequestInfo
                │   ├── ApprovalHistory
                │   │   └── HistoryTimeline
                │   └── ActionForm
                │
                └── Modals
                    ├── ApproveRequestModal
                    ├── ReturnRequestModal
                    └── SupplementRequestModal
```

---

## Layout Components

### Header Component

**Location**: `components/Header.tsx`

**Props**:

```typescript
interface HeaderProps {
  onMenuClick?: () => void;
}
```

**Features**:

- Search input (debounced, searches soldiers + requests)
- User avatar with dropdown (Profile, Settings, Logout)
- Role chip: `ROLE_SYSTEM_ADMIN` "Quản trị hệ thống", `ROLE_ADMIN_UNIT` "Quản lý đơn vị", `ROLE_USER` "Quân nhân", `ROLE_MODERATOR` "Kiểm soát viên"
- Responsive design
- Sticky top positioning

**Styling**:

- Background: White with border-bottom
- Padding: 16px
- Height: 64px

**Interactions**:

- Search: Trigger global search (debounce 300ms)
- Avatar: Open dropdown menu

---

### Sidebar Component

**Location**: `components/Sidebar.tsx`

**Features**:

- Grouped navigation menu (5 sections)
- Active page highlight (left accent bar + secondary color)
- Logout button
- Responsive (collapsible on mobile)

**Menu Items** (from `NAV_GROUPS` in `Sidebar.tsx`):

```
▸ Tổng quan
  🏠 Dashboard            → /dashboard
  🔳 Quét QR cổng         → /scan
▸ Quân nhân
  🛡️ Danh sách quân nhân  → /soldiers
  🚗 Phương tiện          → /vehicles
▸ Yêu cầu ra ngoài
  📄 Giấy ra vào          → /requests
▸ Lịch sử
  🕘 Lịch sử ra vào       → /history
▸ Cấu hình hệ thống
  🏢 Đơn vị               → /units
  👥 Nhóm trình           → /submission-groups
  🗺️ Luồng trình          → /submission-flows
  ⚙️ Cấu hình phê duyệt   → /leave-approval-configs
```

**Styling** (tactical/olive theme, from `Sidebar.tsx`):

- Background: dark olive gradient (`from-[#20281a] to-[#14170f]`)
- Text: White with muted opacity states
- Width: `w-72` (288px, fixed)
- Min height: 100vh
- Active: `bg-white/10` + secondary-400 accent bar; hover: `bg-white/5`

**Logic**:

- Use `usePathname()` for current route detection
- Show active indicator on current page
- Icons via Iconify (`@iconify/react`)

---

### Layout Wrapper

**Location**: `app/(private)/layout.tsx`

**Responsibility**:

- Guard private routes (redirect to login if not authenticated)
- Combine Header + Sidebar + Main content
- Apply global styling

**Props**:

```typescript
interface LayoutProps {
  children: React.ReactNode;
}
```

---

## Page Components

### 1. Login Page

**Location**: `app/(public)/login/page.tsx`

**Features**:

- Username & password input
- Remember me checkbox (optional)
- Login button
- Error messages
- Loading state

**Form Fields**:

```
┌─────────────────────────┐
│                         │
│  Military Manager       │
│  Version 1.0            │
│                         │
│  Username: [_________]  │
│  Password: [_________]  │
│  ☑ Nhớ mật khẩu        │
│                         │
│  [    Đăng nhập    ]    │
│                         │
│  ❌ Lỗi: ...            │
│                         │
└─────────────────────────┘
```

**Validation**:

- Both fields required
- Password min 6 characters (validation on backend)

**Behavior**:

- Redirect to `/dashboard` on success
- Show error toast on failure
- Disable submit while loading

---

### 2. Dashboard Page

**Location**: `app/(private)/dashboard/page.tsx`

**Components**:

- Header title: "Dashboard"
- Three stat cards in grid:
  - Total Personnel
  - Currently In Base
  - Already Out

**Stat Card Component**:

```typescript
interface StatCardProps {
  title: string;
  value: number;
  color?: "green" | "gray" | "blue";
}
```

**Design**:

```
┌─────────────────────┬─────────────────────┬─────────────────────┐
│  Tổng quân nhân     │  Trong doanh trại    │  Đã ra              │
│  125                │  83                 │  42                 │
│  (Gray)             │  (Green)            │  (Gray)             │
└─────────────────────┴─────────────────────┴─────────────────────┘
```

**Implemented (2026-12-09)** — data from `hooks/use-dashboard.ts`:

- Stat cards: Tổng quân nhân, Quân số doanh trại (Trong / Ngoài doanh trại) from `GET /api/dashboard/summary`, Yêu cầu chờ duyệt (count of `GET /api/leave-requests/pending`)
- "Thống kê số lượt ra vào" bar chart (recharts) by unit, Lượt ra / Lượt vào, period select Hôm nay / Tuần này / Tháng này / Năm nay → `GET /api/dashboard/gate-traffic?period=DAY|WEEK|MONTH|YEAR`; skeleton while loading, empty state when no traffic

**Future Enhancements**:

- Recent activity log

---

### 3. Soldiers Page

**Location**: `app/(private)/soldiers/page.tsx`

**Layout**:

```
┌─────────────────────────────────────────────────┐
│ Danh sách quân nhân                [+ Thêm]    │
├─────────────────────────────────────────────────┤
│ 🔍 Tìm kiếm theo tên, số hiệu...   [✕]       │
├─────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────┐│
│ │ STT │ Tên │ Cấp │ Đơn vị │ Chức vụ │ QR │ │
│ ├──────────────────────────────────────────────┤│
│ │ 1   │ Nguyễn Văn A │ Đại úy │... │[QR]│ │
│ │ 2   │ Trần Thị B   │ Trung úy │... │[QR]│ │
│ │ ... │              │        │    │    │ │
│ └──────────────────────────────────────────────┘│
│                  < 1 | 2 | 3 >                  │
└─────────────────────────────────────────────────┘
```

**Sub-Components**:

- **SearchInput**: Debounced 500ms, auto-clears URL param on empty
- **SoldierTable**: Paginated table with columns:

  - STT (index)
  - Tên (name)
  - Cấp (rank)
  - Đơn vị (unit)
  - Chức vụ (position)
  - QR Code (image)
  - Actions (view, edit, delete)

- **QR dialog** (click a QR): enlarged QR, personnel code, "Nguồn mã QR" (`qrSource`: `SYSTEM` "Hệ thống tự tạo" / `EXTERNAL` "Nhập từ bên ngoài") and "Tải xuống QR" (`qr-<code>.png`)

- **SoldierTableRow**: Individual row, columns:

  - QRCodeCell: Generates QR from `qrCode` string using `qrcode` library
  - NameCell: Full name, clickable for details modal
  - ActionCell: Edit/Delete buttons

- **Pagination**: Show page numbers 1, 2, 3, ...

  - Update URL param on click: `?page=2&size=10`

- **AddSoldierModal**: Modal to add new soldier

---

### 4. Add Soldier Modal

**Location**: `components/AddSoldierModal.tsx`

**Trigger**: "Thêm" button on soldiers page

**Form Structure**:

```
┌────────────────────────────────────────────┐
│ Thêm quân nhân mới                    [×]  │
├────────────────────────────────────────────┤
│ THÔNG TIN TÀI KHOẢN                        │
│ Username*    [________________]             │
│ Email*       [________________]             │
│ Password*    [________________] [👁 show]  │
│                                            │
│ THÔNG TIN QUÂN NHÂN                        │
│ Họ tên*      [________________]             │
│ Cấp bậc*     [▼ Select rank ...]          │
│ Đơn vị*      [▼ Select unit ...]          │
│ Chức vụ*     [▼ Select position...]       │
│ Ảnh          [📷 Upload] [Preview]        │
│                                            │
│                      [Hủy]  [Thêm]        │
└────────────────────────────────────────────┘
```

**Features**:

- Form validation with react-hook-form
- Dropdown for rank, unit, position (populated from `/api/common/combobox/*`)
- Image upload component with preview
- Loading state on submit button
- Close on success

**Form Submission**:

1. Validate all required fields
2. Upload image if present
3. Call `useSoldier().createSoldier()` with form data
4. Toast success message
5. Close modal & refresh table

---

### 5. History Page

**Location**: `app/(private)/history/page.tsx`

**Purpose**: Display QR scan logs (entrance/exit)

**Layout**:

```
┌──────────────────────────────────────────────┐
│ Lịch sử ra vào                               │
├──────────────────────────────────────────────┤
│ [Hôm nay ▼] 🔍 Tìm kiếm...     [✕]        │
├──────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────┐│
│ │ STT │ Tên │ Đơn vị │ Giờ vào │ Giờ ra │ │
│ ├────────────────────────────────────────────┤│
│ │ 1   │ Nguyễn Văn A │ Tiểu đoàn 1 │ 08:00 │ │
│ │ 2   │ Trần Thị B   │ Tiểu đoàn 2 │ 08:15 │ │
│ │ ... │              │            │       │ │
│ └────────────────────────────────────────────┘│
│                < 1 | 2 | 3 >                 │
└──────────────────────────────────────────────┘
```

**Features**:

- Date range filter (Today / This week / This month / Custom)
- Search by soldier name
- Table columns:
  - STT
  - Tên (Name)
  - Đơn vị (Unit)
  - Giờ vào (Entry time)
  - Giờ ra (Exit time) - empty if not exited yet
  - Trạng thái (Status: DONG_Y, TU_CHOI, etc.)

**Data Source**: `useQRScan().getQRScanLogs()` → `GET /api/qr-scan-logs` (filters `scanType`, `status`, `direction`; server-side pagination). Times are shown as `dd/mm/yyyy HH:mm` via `formatDateTime` (`lib/date.ts`).

**Pagination**: Show 20 entries per page

---

### 6. Requests Page (Leave Request Management)

**Location**: `app/(private)/requests/page.tsx`

**Purpose**: Manage leave requests ("giấy ra vào") with approval workflow

> **Wording (2026-12-09)**: page title "Quản lý giấy ra vào"; create button "Tạo" (header + dialog); tabs "Chờ tôi duyệt" / "Giấy phép của tôi"; dialogs "Tạo giấy ra vào", "Duyệt giấy phép", "Trả lại giấy phép", "Chi tiết giấy ra vào"; "Trả về" is shown as "Trả lại". The diagrams below are original mockups.

**Pending actions** ("Chờ tôi duyệt"): Chi tiết · Tiếp nhận · Duyệt · Trả lại · Trình tiếp. "Duyệt" is hidden when `GET /api/leave-requests/approval-capability?leaveRequestId=` returns `canApprove: false` (checked sequentially per row); "Trình tiếp" is then solid and a hint shows the limit / reason.

**Create dialog** (`size="2xl"`): "Thời gian bắt đầu" / "Thời gian kết thúc" side by side (stacked on mobile) — `DatePicker` with calendar popover, `granularity="second"`, 24h, `dd/mm/yyyy, HH:mm:ss` (wrapped in `I18nProvider locale="en-GB"` so the date comes before the time); end must be after start. Then "Số lần được phép ra" and "Lý do".

**Layout**:

```
┌────────────────────────────────────────────────────┐
│ Danh sách yêu cầu                                  │
├────────────────────────────────────────────────────┤
│ [Chờ duyệt ▼]  🔍 Tìm kiếm...       [+Tạo mới]   │
├────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────┐│
│ │  □  STT │ Người tạo │ Ngày │ Trạng thái │ HĐ  │ │
│ ├──────────────────────────────────────────────────┤│
│ │  ☑  1   │ Nguyễn A  │ 5/1-5/5 │ TRINH  │ ⋯ │ │
│ │  ☐  2   │ Trần B    │ 5/10-5/12 │ CHUA_XU_LY │ │
│ │  ☐  3   │ Lê C      │ 5/15-5/20 │ DA_DUYET │ │
│ └──────────────────────────────────────────────────┘│
│                   < 1 | 2 | 3 >                    │
│ [✓ Duyệt] [↩ Trả lại] [⬆ Trình cấp cao]          │
└────────────────────────────────────────────────────┘
```

**Sub-Components**:

#### Tab Filter

```
[Chờ duyệt ▼]  // Filters:
               // - Chờ duyệt (pending for me)
               // - Của tôi (my requests)
               // - Tất cả (all - admin only)
```

#### LeaveRequestTable

- Columns:

  - Checkbox (for multi-select)
  - STT
  - Người tạo (Requestor name)
  - Ngày (Leave from-to dates)
  - Trạng thái (Status badge)
  - Hành động (Actions dropdown)

- Expandable rows to show:
  - Reason
  - Allowed exit count
  - Current round number (shown as the major number: `1.0002` → `1`)
  - Approval history

#### Status Badges

```
MO_YEU_CAU   → Gray   "Đang bổ sung"
TRINH        → Blue   "Đã trình"
CHUA_XU_LY   → Yellow "Chờ xử lý"
DA_TIEP_NHAN → Blue   "Đã tiếp nhận"
DA_DUYET     → Green  "Đã duyệt"
TRA_VE       → Red    "Trả lại"
```

#### Action Buttons

- Accept (Tiếp nhận): Only if status = CHUA_XU_LY
- Approve (Duyệt): With optional reason input
- Return (Trả lại): With mandatory reason input (modal)
- Submit-Next (Trình cấp cao): If insufficient permissions
- Resubmit (Trình lại): If owner & status = TRA_VE or MO_YEU_CAU
- Supplement (Bổ sung): If owner & status = DA_DUYET
- View Details (Xem): Show approval history

---

### Request Detail Modal

**Trigger**: Click row or "Xem" button

**Content**:

```
┌────────────────────────────────────────────┐
│ Chi tiết giấy ra vào                [×]  │
├────────────────────────────────────────────┤
│                                            │
│ Người tạo: Nguyễn Văn A                  │
│ Thời gian: 01/05/2026 08:00:00 →         │
│            05/05/2026 17:30:00           │
│ Lý do:      Việc gia đình                 │
│ Số lần ra:  3/3                           │
│                                            │
│ ─── LỊCH SỬ DUYỆT ───                     │
│                                            │
│ Round 1.0001 [✓ TRINH]      2026-04-21   │
│   Người tạo: Nguyễn Văn A                │
│   Lý do: Xin nghỉ gia đình                │
│                                            │
│ Round 1.0002 [⏳ CHUA_XU_LY] 2026-04-21   │
│   Chờ duyệt: Trần Văn B (Trưởng đơn vị) │
│   Lý do: (chưa có)                        │
│                                            │
│ ─── HÀNH ĐỘNG ───                         │
│                                            │
│ [Tiếp nhận] [Duyệt] [Trả lại] [Trình ⬆]  │
│                                            │
└────────────────────────────────────────────┘
```

---

### Approval Action Modals

#### Approve Modal

```
┌───────────────────────────────────┐
│ Duyệt yêu cầu                [×] │
├───────────────────────────────────┤
│ Lý do (tuỳ chọn):                 │
│ [_________________________]        │
│                                   │
│          [Hủy] [Duyệt]            │
└───────────────────────────────────┘
```

#### Return Modal

```
┌───────────────────────────────────┐
│ Trả lại giấy phép             [×] │
├───────────────────────────────────┤
│ Lý do (bắt buộc) *:               │
│ [_________________________]        │
│ (Yêu cầu phải nhập lý do)         │
│                                   │
│          [Hủy] [Trả lại]          │
└───────────────────────────────────┘
```

#### Supplement Modal

```
┌───────────────────────────────────┐
│ Bổ sung yêu cầu               [×] │
├───────────────────────────────────┤
│ Từ: [01/05/2026, 08:00:00 📅]      │
│ Đến: [05/05/2026, 17:30:00 📅]     │
│ Số lần được ra: [3]               │
│ Lý do (tuỳ chọn):                 │
│ [_________________________]        │
│                                   │
│       [Hủy] [Bổ sung]             │
└───────────────────────────────────┘
```

---

## Vehicle UI Components

Added 2026-07-21 for the vehicle management feature (see `SYSTEM_SPEC.md` → Vehicle Management Module).

### `/vehicles` Page

**Location**: `app/(private)/vehicles/page.tsx`

- Search (biển số / hãng / dòng) + pagination, mirrors the `/units` page pattern
- "Add" flow requires typing a raw `personnelId` (no name-search endpoint on backend)
- Row actions: view / edit / delete → `VehicleDeleteModal`

### `SoldierVehicleModal`

**Location**: `components/SoldierVehicleModal.tsx`

- Opened from the per-soldier "Phương tiện" action on `SoldierTable`
- Title: "Phương tiện của <họ tên>" (the personnel code is not shown in the title)
- View / create / edit / delete a single soldier's vehicle + images
- Uses `getVehicleByPersonnelId`, `attachVehicle`, `updateVehicle`, `deleteVehicle`

### `VehicleFormFields`

**Location**: `components/VehicleFormFields.tsx`

- Shared form fields: Loại xe (select: Ô tô / Xe máy / Xe điện / Khác), Hãng, Dòng, Biển số
- Reused by the Add-Soldier modal (switch-gated section) and `SoldierVehicleModal`

### `VehicleImagesUpload`

**Location**: `components/VehicleImagesUpload.tsx`

- Multi-image upload (≤10) via `uploadVehicleImage` (`category=vehicle`)
- Editing a persisted vehicle: removing a saved image calls `deleteVehicleImage` immediately (server-side delete; not restored on Cancel)
- Renders images through `lib/image-url.ts` (prefixes `NEXT_PUBLIC_BASE_API`)

### `VehicleDeleteModal`

**Location**: `components/VehicleDeleteModal.tsx`

- Confirmation modal for deleting a vehicle (and all its images)

---

## Reusable Components

### StatusBadge Component

```typescript
interface StatusBadgeProps {
  status: "MO_YEU_CAU" | "TRINH" | "CHUA_XU_LY" | "DA_TIEP_NHAN" | "DA_DUYET" | "TRA_VE";
  size?: "sm" | "md" | "lg";
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({status, size = "md"}) => {
  const statusConfig = {
    MO_YEU_CAU: {color: "default", label: "Đang bổ sung"},
    TRINH: {color: "primary", label: "Đã trình"},
    CHUA_XU_LY: {color: "warning", label: "Chờ xử lý"},
    DA_TIEP_NHAN: {color: "primary", label: "Đã tiếp nhận"},
    DA_DUYET: {color: "success", label: "Đã duyệt"},
    TRA_VE: {color: "danger", label: "Trả lại"},
  };
  return <Chip color={statusConfig[status].color} size={size}>
    {statusConfig[status].label}
  </Chip>;
};
```

### ImageUpload Component

```typescript
interface ImageUploadProps {
  onUpload: (imagePath: string) => void;
  category?: "personnel" | "region" | "unit" | "vehicle";
  maxSizeMB?: number;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  onUpload,
  category = "personnel",
  maxSizeMB = 5,
}) => {
  // Features:
  // - File type validation (jpg, png, webp)
  // - File size validation
  // - Progress indicator
  // - Preview image
  // - Cancel upload
};
```

### QRCodeCell Component

```typescript
interface QRCodeCellProps {
  value: string; // QR code data
  size?: number; // Image size in px
}

export const QRCodeCell: React.FC<QRCodeCellProps> = ({
  value,
  size = 100,
}) => {
  // Uses 'qrcode' library to generate QR image
  // Displays 100x100px image by default
  // Shows loading spinner while generating
};
```

### ConfirmModal Component

```typescript
interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDangerous?: boolean; // Red button
}
```

---

## Form Patterns

### Using react-hook-form

```typescript
import {useForm} from "react-hook-form";

const {register, handleSubmit, formState: {errors, isSubmitting}} = useForm({
  defaultValues: {...},
});

const onSubmit = handleSubmit(async (data) => {
  try {
    await apiCall(data);
    toast.success("Success");
  } catch (error) {
    toast.error(error.message);
  }
});

return (
  <form onSubmit={onSubmit}>
    <Input
      {...register("username", {required: "Required"})}
      errorMessage={errors.username?.message}
      isInvalid={!!errors.username}
    />
    <Button type="submit" isLoading={isSubmitting}>
      Submit
    </Button>
  </form>
);
```

---

## Styling Guidelines

### Color Scheme (Tailwind)

```
Primary:        Blue-600     (#2563eb)
Secondary:      Gray-600     (#4b5563)
Success:        Green-600    (#16a34a)
Warning:        Yellow-500   (#eab308)
Danger:         Red-600      (#dc2626)
Background:     Gray-50      (#f9fafb)
Border:         Gray-200     (#e5e7eb)
Text Primary:   Gray-900     (#111827)
Text Secondary: Gray-600     (#4b5563)
```

### Spacing

```
Padding:        8, 12, 16, 24, 32, 40
Margin:         8, 12, 16, 24, 32
Border Radius:  4, 6, 8, 12, 16
```

### Typography

```
H1:  32px bold      (page title)
H2:  24px semibold  (section title)
H3:  18px semibold  (subsection)
Body: 14px regular  (default)
Small: 12px regular (labels, hints)
```

---

## Responsive Design

### Breakpoints

```
Mobile:   < 640px   (default)
Tablet:   640px - 1024px
Desktop:  > 1024px
```

### Sidebar Behavior

```
Desktop:  Fixed left sidebar (256px)
Tablet:   Collapsible sidebar
Mobile:   Hidden, accessible via hamburger menu
```

### Table Behavior

```
Desktop:  Show all columns
Tablet:   Hide non-essential columns, show in expanded row
Mobile:   Show only name + status + action button (drawer for details)
```

---

## Accessibility

### ARIA Labels

- Buttons: Add `aria-label` for icon-only buttons
- Tables: Add `aria-label` to table
- Forms: Link `label` with `htmlFor` to input `id`
- Modals: Add `role="dialog"` and `aria-labelledby`

### Keyboard Navigation

- Tab through form inputs
- Enter to submit forms
- Escape to close modals
- Arrow keys for menu navigation

### Color Contrast

- Text: Minimum 4.5:1 ratio
- UI Components: Minimum 3:1 ratio

---

**Document End**
