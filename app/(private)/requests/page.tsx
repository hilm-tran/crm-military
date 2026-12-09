"use client";

import { PageHeader } from "@/components/PageHeader";
import {
  LeaveApprovalCapability,
  LeaveRequest,
  LeaveRequestHistory,
  useLeaveRequest,
} from "@/hooks/use-leave-request";
import {
  Button,
  Card,
  Chip,
  DatePicker,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  NumberInput,
  Skeleton,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  Tabs,
  Textarea,
  useDisclosure,
} from "@heroui/react";
import { CalendarDateTime } from "@internationalized/date";
import { I18nProvider } from "@react-aria/i18n";
import { Icon } from "@iconify/react";
import { useCallback, useEffect, useState } from "react";
import { formatDateTime } from "@/lib/date";

// ─── Status helpers ──────────────────────────────────────────────────────────

const STATUS_LABEL: Record<string, string> = {
  MO_YEU_CAU: "Đang bổ sung",
  TRINH: "Đã trình",
  CHUA_XU_LY: "Chờ xử lý",
  DA_TIEP_NHAN: "Đã tiếp nhận",
  DA_DUYET: "Đã duyệt",
  TU_CHOI: "Từ chối",
  TRA_VE: "Trả lại",
};

const STATUS_COLOR: Record<
  string,
  "default" | "primary" | "success" | "warning" | "danger"
> = {
  MO_YEU_CAU: "default",
  TRINH: "primary",
  CHUA_XU_LY: "warning",
  DA_TIEP_NHAN: "primary",
  DA_DUYET: "success",
  TU_CHOI: "danger",
  TRA_VE: "danger",
};

// BE round is "<major>.<step>" (e.g. "1.0002"); only the major number is shown.
function formatRound(round?: string | null) {
  if (!round) return "—";

  return round.split(".")[0];
}

function StatusChip({ status }: { status: string }) {
  return (
    <Chip
      size="sm"
      color={STATUS_COLOR[status] ?? "default"}
      variant="flat"
    >
      {STATUS_LABEL[status] ?? status}
    </Chip>
  );
}

// ─── Create modal ────────────────────────────────────────────────────────────

interface CreateModalProps {
  isOpen: boolean;
  onOpenChange: () => void;
  onSuccess: () => void;
}

function CreateLeaveModal({ isOpen, onOpenChange, onSuccess }: CreateModalProps) {
  const { createLeaveRequest } = useLeaveRequest();
  const [leaveFrom, setLeaveFrom] = useState<CalendarDateTime | null>(null);
  const [leaveTo, setLeaveTo] = useState<CalendarDateTime | null>(null);
  const isRangeInvalid = !!leaveFrom && !!leaveTo && leaveTo.compare(leaveFrom) <= 0;
  const [allowedOutCount, setAllowedOutCount] = useState(1);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (onClose: () => void) => {
    if (!leaveFrom || !leaveTo || isRangeInvalid) return;
    try {
      setIsSubmitting(true);
      await createLeaveRequest({
        leaveFrom: leaveFrom.toString(),
        leaveTo: leaveTo.toString(),
        allowedOutCount,
        reason: reason || undefined,
      });
      setLeaveFrom(null);
      setLeaveTo(null);
      setAllowedOutCount(1);
      setReason("");
      onClose();
      onSuccess();
    } catch {
      // toast handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="2xl">
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>Tạo giấy ra vào</ModalHeader>
            <ModalBody className="gap-3">
              {/* en-GB: "dd/mm/yyyy, HH:mm:ss" (vi-VN would put the time before the date) */}
              <I18nProvider locale="en-GB">
              <div className="flex flex-col sm:flex-row gap-3">
                <DatePicker
                  shouldForceLeadingZeros
                  showMonthAndYearPickers
                  granularity="second"
                  hourCycle={24}
                  label="Thời gian bắt đầu"
                  value={leaveFrom}
                  onChange={setLeaveFrom}
                  isRequired
                />
                <DatePicker
                  shouldForceLeadingZeros
                  showMonthAndYearPickers
                  granularity="second"
                  hourCycle={24}
                  label="Thời gian kết thúc"
                  isInvalid={isRangeInvalid}
                  errorMessage="Thời gian kết thúc phải sau thời gian bắt đầu"
                  value={leaveTo}
                  onChange={setLeaveTo}
                  isRequired
                />
              </div>
              </I18nProvider>
              <NumberInput
                label="Số lần được phép ra"
                value={allowedOutCount}
                onValueChange={setAllowedOutCount}
                minValue={1}
              />
              <Textarea
                label="Lý do (không bắt buộc)"
                placeholder="Nhập lý do..."
                value={reason}
                onValueChange={setReason}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onClose}>
                Hủy
              </Button>
              <Button
                color="primary"
                isLoading={isSubmitting}
                isDisabled={!leaveFrom || !leaveTo || isRangeInvalid}
                onPress={() => handleSubmit(onClose)}
              >
                Tạo
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

// ─── Approve modal ───────────────────────────────────────────────────────────

interface ApproveModalProps {
  isOpen: boolean;
  onOpenChange: () => void;
  requestId: string | null;
  onSuccess: () => void;
}

function ApproveModal({ isOpen, onOpenChange, requestId, onSuccess }: ApproveModalProps) {
  const { approveLeaveRequest } = useLeaveRequest();
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (onClose: () => void) => {
    if (!requestId) return;
    try {
      setIsSubmitting(true);
      await approveLeaveRequest(requestId, reason ? { reason } : undefined);
      setReason("");
      onClose();
      onSuccess();
    } catch {
      // toast handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>Duyệt giấy phép</ModalHeader>
            <ModalBody>
              <Textarea
                label="Ghi chú (không bắt buộc)"
                placeholder="Nhập ghi chú khi duyệt..."
                value={reason}
                onValueChange={setReason}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onClose}>
                Hủy
              </Button>
              <Button
                color="success"
                isLoading={isSubmitting}
                onPress={() => handleSubmit(onClose)}
              >
                Xác nhận duyệt
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

// ─── Return modal ────────────────────────────────────────────────────────────

interface ReturnModalProps {
  isOpen: boolean;
  onOpenChange: () => void;
  requestId: string | null;
  onSuccess: () => void;
}

function ReturnModal({ isOpen, onOpenChange, requestId, onSuccess }: ReturnModalProps) {
  const { returnLeaveRequest } = useLeaveRequest();
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (onClose: () => void) => {
    if (!requestId || !reason.trim()) return;
    try {
      setIsSubmitting(true);
      await returnLeaveRequest(requestId, { reason });
      setReason("");
      onClose();
      onSuccess();
    } catch {
      // toast handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>Trả lại giấy phép</ModalHeader>
            <ModalBody>
              <Textarea
                label="Lý do trả lại"
                placeholder="Nhập lý do trả lại (bắt buộc)..."
                value={reason}
                onValueChange={setReason}
                isRequired
                minRows={3}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onClose}>
                Hủy
              </Button>
              <Button
                color="danger"
                isLoading={isSubmitting}
                isDisabled={!reason.trim()}
                onPress={() => handleSubmit(onClose)}
              >
                Trả lại
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

// ─── Detail + History modal ──────────────────────────────────────────────────

interface DetailModalProps {
  isOpen: boolean;
  onOpenChange: () => void;
  request: LeaveRequest | null;
}

function DetailModal({ isOpen, onOpenChange, request }: DetailModalProps) {
  const { getLeaveRequestHistories } = useLeaveRequest();
  const [histories, setHistories] = useState<LeaveRequestHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !request) return;
    setIsLoading(true);
    getLeaveRequestHistories(request.id)
      .then((res: any) => setHistories(res?.data ?? []))
      .catch(() => setHistories([]))
      .finally(() => setIsLoading(false));
  }, [isOpen, request, getLeaveRequestHistories]);

  if (!request) return null;

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="2xl" scrollBehavior="inside">
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>Chi tiết giấy ra vào</ModalHeader>
            <ModalBody className="gap-4">
              {/* Request info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-default-500">Thời gian:</span>
                  <p className="font-medium">
                    {formatDateTime(request.leaveFrom, true)} → {formatDateTime(request.leaveTo, true)}
                  </p>
                </div>
                <div>
                  <span className="text-default-500">Trạng thái:</span>
                  <div className="mt-1">
                    <StatusChip status={request.status} />
                  </div>
                </div>
                <div>
                  <span className="text-default-500">Số lần được phép ra:</span>
                  <p className="font-medium">{request.allowedOutCount}</p>
                </div>
                <div>
                  <span className="text-default-500">Số lần đã ra:</span>
                  <p className="font-medium">{request.usedOutCount ?? 0}</p>
                </div>
                <div>
                  <span className="text-default-500">Vòng hiện tại:</span>
                  <p className="font-medium">{formatRound(request.currentRound)}</p>
                </div>
                <div>
                  <span className="text-default-500">Người duyệt hiện tại:</span>
                  <p className="font-medium">{request.currentAssignee}</p>
                </div>
              </div>

              {/* History timeline */}
              <div>
                <p className="font-semibold mb-2">Lịch sử duyệt</p>
                {isLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-12 rounded" />
                    ))}
                  </div>
                ) : histories.length === 0 ? (
                  <p className="text-default-400 text-sm">Chưa có lịch sử</p>
                ) : (
                  <div className="relative pl-4 border-l-2 border-divider space-y-4">
                    {histories.map((h) => (
                      <div key={h.id} className="relative">
                        <div className="absolute -left-[21px] w-3 h-3 rounded-full bg-primary-400 border-2 border-content1" />
                        <div className="bg-default-100 rounded-lg p-3 text-sm">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium">
                              Round {h.round} — {h.assignee}
                            </span>
                            <StatusChip status={h.status} />
                          </div>
                          {h.reason && (
                            <p className="text-default-500 italic">
                              &quot;{h.reason}&quot;
                            </p>
                          )}
                          {h.createdAt && (
                            <p className="text-default-400 text-xs mt-1">
                              {formatDateTime(h.createdAt)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onClose}>
                Đóng
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────

// Show the personnel name if the API provides one (any of these fields);
// otherwise fall back to the id. No extra detail call — waiting on BE to add
// a name field to LeaveRequestResponse.
const personnelLabel = (req: any) =>
  req.militaryPersonnelFullName ??
  req.militaryPersonnelName ??
  req.militaryPersonnel?.fullName ??
  req.fullName ??
  req.militaryPersonnelId;

export default function RequestPage() {
  const {
    getMyLeaveRequests,
    getPendingLeaveRequests,
    getApprovalCapability,
    acceptLeaveRequest,
    resubmitLeaveRequest,
    supplementLeaveRequest,
    submitNextLeaveRequest,
  } = useLeaveRequest();

  const [tab, setTab] = useState<"my" | "pending">("pending");
  const [myRequests, setMyRequests] = useState<LeaveRequest[]>([]);
  const [pendingRequests, setPendingRequests] = useState<LeaveRequest[]>([]);
  // leaveRequestId -> capability; missing entry = unknown (show all actions)
  const [capabilities, setCapabilities] = useState<
    Record<string, LeaveApprovalCapability>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [actionTargetId, setActionTargetId] = useState<string | null>(null);

  const detailModal = useDisclosure();
  const approveModal = useDisclosure();
  const returnModal = useDisclosure();
  const createModal = useDisclosure();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [myRes, pendingRes] = await Promise.allSettled([
        getMyLeaveRequests(),
        getPendingLeaveRequests(),
      ]);
      if (myRes.status === "fulfilled") {
        const myRaw = (myRes.value as any)?.data;
        setMyRequests(Array.isArray(myRaw) ? myRaw : myRaw?.content ?? []);
      }
      if (pendingRes.status === "fulfilled") {
        const pendingRaw = (pendingRes.value as any)?.data;
        setPendingRequests(Array.isArray(pendingRaw) ? pendingRaw : pendingRaw?.content ?? []);
      }
    } finally {
      setIsLoading(false);
    }
  }, [getMyLeaveRequests, getPendingLeaveRequests]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // One request at a time: parallel calls would each spin up a cold Lambda.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const next: Record<string, LeaveApprovalCapability> = {};

      for (const req of pendingRequests) {
        try {
          next[req.id] = await getApprovalCapability(String(req.id));
        } catch {
          // unknown -> keep every action visible
        }
        if (cancelled) return;
      }
      setCapabilities(next);
    })();

    return () => {
      cancelled = true;
    };
  }, [pendingRequests, getApprovalCapability]);

  const openDetail = (req: LeaveRequest) => {
    setSelectedRequest(req);
    detailModal.onOpen();
  };

  const openApprove = (id: string) => {
    setActionTargetId(id);
    approveModal.onOpen();
  };

  const openReturn = (id: string) => {
    setActionTargetId(id);
    returnModal.onOpen();
  };

  const handleAccept = async (id: string) => {
    try {
      await acceptLeaveRequest(id);
      loadData();
    } catch {
      // toast handled in hook
    }
  };

  const handleSubmitNext = async (id: string) => {
    try {
      await submitNextLeaveRequest(id);
      loadData();
    } catch {
      // toast handled in hook
    }
  };

  const handleResubmit = async (id: string) => {
    try {
      await resubmitLeaveRequest(id);
      loadData();
    } catch {
      // toast handled in hook
    }
  };

  const handleSupplement = async (req: LeaveRequest) => {
    try {
      await supplementLeaveRequest(req.id, {
        leaveFrom: req.leaveFrom,
        leaveTo: req.leaveTo,
        allowedOutCount: req.allowedOutCount,
      });
      loadData();
    } catch {
      // toast handled in hook
    }
  };

  const skeletonRows = Array.from({ length: 4 });

  // ── Pending table ──────────────────────────────────────────────────────────
  const PendingActions = ({ req }: { req: LeaveRequest }) => (
    <div className="flex gap-1 flex-wrap">
      <Button size="sm" variant="flat" onPress={() => openDetail(req)}>
        Chi tiết
      </Button>
      <Button
        size="sm"
        color="default"
        variant="flat"
        onPress={() => handleAccept(req.id)}
      >
        Tiếp nhận
      </Button>
      {capabilities[req.id]?.canApprove !== false && (
        <Button
          size="sm"
          color="success"
          variant="flat"
          onPress={() => openApprove(req.id)}
        >
          Duyệt
        </Button>
      )}
      <Button
        size="sm"
        color="danger"
        variant="flat"
        onPress={() => openReturn(req.id)}
      >
        Trả lại
      </Button>
      <Button
        size="sm"
        color="warning"
        variant={capabilities[req.id]?.canApprove === false ? "solid" : "flat"}
        onPress={() => handleSubmitNext(req.id)}
      >
        Trình tiếp
      </Button>
      {capabilities[req.id]?.canApprove === false && (
        <p className="basis-full text-xs text-warning-600">
          {capabilities[req.id]?.maxApprovalDays
            ? `Vượt hạn mức duyệt (${capabilities[req.id]?.requestedDays}/${capabilities[req.id]?.maxApprovalDays} ngày) — cần trình cấp trên`
            : capabilities[req.id]?.reason || "Thuộc thẩm quyền cấp trên — cần trình tiếp"}
        </p>
      )}
    </div>
  );

  const PendingTable = () => (
    <>
      <div className="hidden sm:block">
        <Table aria-label="Giấy phép chờ duyệt">
          <TableHeader>
            <TableColumn>STT</TableColumn>
            <TableColumn>NHÂN SỰ</TableColumn>
            <TableColumn>THỜI GIAN</TableColumn>
            <TableColumn>SỐ LẦN RA</TableColumn>
            <TableColumn>VÒNG</TableColumn>
            <TableColumn>TRẠNG THÁI</TableColumn>
            <TableColumn>HÀNH ĐỘNG</TableColumn>
          </TableHeader>
          <TableBody>
            {isLoading
              ? skeletonRows.map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full rounded" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : pendingRequests.length === 0
                ? (
                  <TableRow>
                    <TableCell className="text-center text-default-400 py-8" colSpan={7}>
                      Không có giấy phép chờ duyệt
                    </TableCell>
                  </TableRow>
                )
                : pendingRequests.map((req, i) => (
                    <TableRow key={req.id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>
                        {personnelLabel(req)}
                      </TableCell>
                      <TableCell>
                        {formatDateTime(req.leaveFrom, true)} → {formatDateTime(req.leaveTo, true)}
                      </TableCell>
                      <TableCell>{req.allowedOutCount}</TableCell>
                      <TableCell>{formatRound(req.currentRound)}</TableCell>
                      <TableCell>
                        <StatusChip status={req.status} />
                      </TableCell>
                      <TableCell>
                        <PendingActions req={req} />
                      </TableCell>
                    </TableRow>
                  ))}
          </TableBody>
        </Table>
      </div>

      <div className="sm:hidden flex flex-col gap-3">
        {isLoading ? (
          skeletonRows.map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-4 w-full rounded" />
            </Card>
          ))
        ) : pendingRequests.length === 0 ? (
          <p className="text-center text-default-400 py-8">
            Không có giấy phép chờ duyệt
          </p>
        ) : (
          pendingRequests.map((req) => (
            <Card key={req.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium min-w-0 truncate">
                  {personnelLabel(req)}
                </p>
                <StatusChip status={req.status} />
              </div>
              <div className="mt-2 text-xs text-default-500 space-y-0.5">
                <p>
                  Thời gian: {formatDateTime(req.leaveFrom, true)} → {formatDateTime(req.leaveTo, true)}
                </p>
                <p>
                  Số lần ra: {req.allowedOutCount} · Vòng: {formatRound(req.currentRound)}
                </p>
              </div>
              <div className="mt-3">
                <PendingActions req={req} />
              </div>
            </Card>
          ))
        )}
      </div>
    </>
  );

  // ── My requests table ──────────────────────────────────────────────────────
  const MyActions = ({ req }: { req: LeaveRequest }) => (
    <div className="flex gap-1 flex-wrap">
      <Button size="sm" variant="flat" onPress={() => openDetail(req)}>
        Chi tiết
      </Button>
      {(req.status === "TRA_VE" || req.status === "MO_YEU_CAU") && (
        <Button
          size="sm"
          color="primary"
          variant="flat"
          onPress={() => handleResubmit(req.id)}
        >
          Trình lại
        </Button>
      )}
      {req.status === "DA_DUYET" && (
        <Button
          size="sm"
          color="warning"
          variant="flat"
          onPress={() => handleSupplement(req)}
        >
          Bổ sung
        </Button>
      )}
    </div>
  );

  const MyTable = () => (
    <>
      <div className="hidden sm:block">
        <Table aria-label="Giấy phép của tôi">
          <TableHeader>
            <TableColumn>STT</TableColumn>
            <TableColumn>THỜI GIAN</TableColumn>
            <TableColumn>SỐ LẦN RA / ĐÃ RA</TableColumn>
            <TableColumn>VÒNG</TableColumn>
            <TableColumn>TRẠNG THÁI</TableColumn>
            <TableColumn>HÀNH ĐỘNG</TableColumn>
          </TableHeader>
          <TableBody>
            {isLoading
              ? skeletonRows.map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full rounded" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : myRequests.length === 0
                ? (
                  <TableRow>
                    <TableCell className="text-center text-default-400 py-8" colSpan={6}>
                      Chưa có giấy phép nào
                    </TableCell>
                  </TableRow>
                )
                : myRequests.map((req, i) => (
                    <TableRow key={req.id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>
                        {formatDateTime(req.leaveFrom, true)} → {formatDateTime(req.leaveTo, true)}
                      </TableCell>
                      <TableCell>
                        {req.allowedOutCount} / {req.usedOutCount ?? 0}
                      </TableCell>
                      <TableCell>{formatRound(req.currentRound)}</TableCell>
                      <TableCell>
                        <StatusChip status={req.status} />
                      </TableCell>
                      <TableCell>
                        <MyActions req={req} />
                      </TableCell>
                    </TableRow>
                  ))}
          </TableBody>
        </Table>
      </div>

      <div className="sm:hidden flex flex-col gap-3">
        {isLoading ? (
          skeletonRows.map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-4 w-full rounded" />
            </Card>
          ))
        ) : myRequests.length === 0 ? (
          <p className="text-center text-default-400 py-8">Chưa có giấy phép nào</p>
        ) : (
          myRequests.map((req) => (
            <Card key={req.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium">
                  {formatDateTime(req.leaveFrom, true)} → {formatDateTime(req.leaveTo, true)}
                </p>
                <StatusChip status={req.status} />
              </div>
              <p className="mt-2 text-xs text-default-500">
                Số lần ra/đã ra: {req.allowedOutCount} / {req.usedOutCount ?? 0} · Vòng: {formatRound(req.currentRound)}
              </p>
              <div className="mt-3">
                <MyActions req={req} />
              </div>
            </Card>
          ))
        )}
      </div>
    </>
  );

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <PageHeader
        icon="mdi:file-document-edit-outline"
        title="Quản lý giấy ra vào"
        subtitle="Theo dõi, trình và phê duyệt giấy ra vào"
        action={
          <Button className="w-full sm:w-auto" color="primary" onPress={createModal.onOpen} startContent={<Icon icon="mdi:plus" />}>
            Tạo
          </Button>
        }
      />

      <Tabs
        selectedKey={tab}
        onSelectionChange={(k) => setTab(k as "my" | "pending")}
        color="primary"
      >
        <Tab key="pending" title={`Chờ tôi duyệt (${pendingRequests.length})`}>
          <PendingTable />
        </Tab>
        <Tab key="my" title={`Giấy phép của tôi (${myRequests.length})`}>
          <MyTable />
        </Tab>
      </Tabs>

      {/* Modals */}
      <CreateLeaveModal
        isOpen={createModal.isOpen}
        onOpenChange={createModal.onOpenChange}
        onSuccess={loadData}
      />
      <DetailModal
        isOpen={detailModal.isOpen}
        onOpenChange={detailModal.onOpenChange}
        request={selectedRequest}
      />
      <ApproveModal
        isOpen={approveModal.isOpen}
        onOpenChange={approveModal.onOpenChange}
        requestId={actionTargetId}
        onSuccess={loadData}
      />
      <ReturnModal
        isOpen={returnModal.isOpen}
        onOpenChange={returnModal.onOpenChange}
        requestId={actionTargetId}
        onSuccess={loadData}
      />
    </div>
  );
}
