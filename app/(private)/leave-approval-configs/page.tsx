"use client";

import { PageHeader } from "@/components/PageHeader";
import { ComboboxItem, useCombobox } from "@/hooks/use-combobox";
import { useDebounce } from "@/hooks/use-debounce";
import { LeaveApprovalConfig, useLeaveApprovalConfig } from "@/hooks/use-leave-approval-config";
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
  Pagination,
  Select,
  SelectItem,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  useDisclosure,
} from "@heroui/react";
import { Icon } from "@iconify/react";
import { CalendarDate, parseDate } from "@internationalized/date";
import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/date";

function positionLabel(code: string, positions: ComboboxItem[], positionName?: string) {
  return positionName ?? positions.find((p) => p.code === code)?.name ?? code;
}

// ─── Form modal ───────────────────────────────────────────────────────────────

interface FormModalProps {
  isOpen: boolean;
  onOpenChange: () => void;
  editing: LeaveApprovalConfig | null;
  positions: ComboboxItem[];
  onSuccess: () => void;
}

function ConfigFormModal({ isOpen, onOpenChange, editing, positions, onSuccess }: FormModalProps) {
  const { createConfig, updateConfig } = useLeaveApprovalConfig();
  const [position, setPosition] = useState<Set<string>>(new Set());
  const [maxDays, setMaxDays] = useState(5);
  const [effectiveFrom, setEffectiveFrom] = useState<CalendarDate | null>(null);
  const [effectiveTo, setEffectiveTo] = useState<CalendarDate | null>(null);
  const [active, setActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPosition(editing?.militaryPosition ? new Set([editing.militaryPosition]) : new Set());
      setMaxDays(editing?.maxApprovalDays ?? 5);
      setEffectiveFrom(editing?.effectiveFrom ? parseDate(editing.effectiveFrom.slice(0, 10)) : null);
      setEffectiveTo(editing?.effectiveTo ? parseDate(editing.effectiveTo.slice(0, 10)) : null);
      setActive(editing?.active ?? true);
    }
  }, [isOpen, editing]);

  const selectedPosition = Array.from(position)[0] ?? "";
  const isValid = selectedPosition && maxDays > 0 && effectiveFrom && effectiveTo;

  const handleSubmit = async (onClose: () => void) => {
    if (!isValid) return;
    try {
      setIsSubmitting(true);
      const payload = {
        militaryPosition: selectedPosition,
        maxApprovalDays: maxDays,
        effectiveFrom: effectiveFrom!.toString(),
        effectiveTo: effectiveTo!.toString(),
        active,
      };
      if (editing) {
        await updateConfig({ id: editing.id, ...payload });
      } else {
        await createConfig(payload);
      }
      onClose();
      onSuccess();
    } catch {
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="lg">
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>{editing ? "Sửa cấu hình" : "Thêm cấu hình phê duyệt"}</ModalHeader>
            <ModalBody className="gap-3">
              <Select
                label="Chức vụ"
                placeholder="Chọn chức vụ"
                selectedKeys={position}
                onSelectionChange={(keys) => setPosition(keys as Set<string>)}
                isRequired
                isDisabled={!!editing}
              >
                {positions.map((p) => (
                  <SelectItem key={p.code}>{p.name}</SelectItem>
                ))}
              </Select>
              <NumberInput
                label="Số ngày tối đa được duyệt"
                value={maxDays}
                onValueChange={setMaxDays}
                minValue={1}
                isRequired
              />
              <div className="flex flex-col sm:flex-row gap-3">
                <DatePicker
                  shouldForceLeadingZeros
                  showMonthAndYearPickers
                  label="Hiệu lực từ"
                  value={effectiveFrom}
                  onChange={setEffectiveFrom}
                  isRequired
                />
                <DatePicker
                  shouldForceLeadingZeros
                  showMonthAndYearPickers
                  label="Hiệu lực đến"
                  value={effectiveTo}
                  onChange={setEffectiveTo}
                  isRequired
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch isSelected={active} onValueChange={setActive} />
                <span className="text-sm">Đang áp dụng</span>
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onClose}>Hủy</Button>
              <Button
                color="primary"
                isLoading={isSubmitting}
                isDisabled={!isValid}
                onPress={() => handleSubmit(onClose)}
              >
                {editing ? "Lưu" : "Thêm"}
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

// ─── Delete confirm ───────────────────────────────────────────────────────────

interface DeleteModalProps {
  isOpen: boolean;
  onOpenChange: () => void;
  target: LeaveApprovalConfig | null;
  positions: ComboboxItem[];
  onSuccess: () => void;
}

function DeleteModal({ isOpen, onOpenChange, target, positions, onSuccess }: DeleteModalProps) {
  const { deleteConfig } = useLeaveApprovalConfig();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (onClose: () => void) => {
    if (!target) return;
    try {
      setIsDeleting(true);
      await deleteConfig(target.id);
      onClose();
      onSuccess();
    } catch {
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>Xóa cấu hình</ModalHeader>
            <ModalBody>
              <p>Xóa cấu hình phê duyệt cho <strong>{positionLabel(target?.militaryPosition ?? "", positions, target?.militaryPositionName)}</strong>?</p>
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onClose}>Hủy</Button>
              <Button color="danger" isLoading={isDeleting} onPress={() => handleDelete(onClose)}>Xóa</Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10;

export default function LeaveApprovalConfigsPage() {
  const { getConfigs, toggleConfigActive } = useLeaveApprovalConfig();
  const { getPositions } = useCombobox();
  const [positions, setPositions] = useState<ComboboxItem[]>([]);
  const [configs, setConfigs] = useState<LeaveApprovalConfig[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebounce(keyword, 500);
  const [isLoading, setIsLoading] = useState(true);
  const [editing, setEditing] = useState<LeaveApprovalConfig | null>(null);
  const [deleting, setDeleting] = useState<LeaveApprovalConfig | null>(null);

  const formModal = useDisclosure();
  const deleteModal = useDisclosure();

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getConfigs();
      const raw = (res as any)?.data;
      const list: LeaveApprovalConfig[] = Array.isArray(raw) ? raw : raw?.content ?? [];
      const filtered = debouncedKeyword
        ? list.filter((c) =>
            positionLabel(c.militaryPosition, positions, c.militaryPositionName).toLowerCase().includes(debouncedKeyword.toLowerCase())
          )
        : list;
      setTotalPages(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
      setConfigs(filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
    } catch {
      setConfigs([]);
    } finally {
      setIsLoading(false);
    }
  }, [getConfigs, debouncedKeyword, page, positions]);

  useEffect(() => { getPositions().then(setPositions); }, [getPositions]);
  useEffect(() => { setPage(1); }, [debouncedKeyword]);
  useEffect(() => { load(); }, [load]);

  const handleToggle = async (id: string) => {
    await toggleConfigActive(id).catch(() => {});
    load();
  };

  const openAdd = () => { setEditing(null); formModal.onOpen(); };
  const openEdit = (c: LeaveApprovalConfig) => { setEditing(c); formModal.onOpen(); };
  const openDelete = (c: LeaveApprovalConfig) => { setDeleting(c); deleteModal.onOpen(); };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <PageHeader
        icon="mdi:cog-outline"
        title="Cấu hình phê duyệt"
        subtitle="Giới hạn số ngày ra ngoài tối đa theo chức vụ"
      />

      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center sm:justify-between">
        <Input
          className="w-full sm:max-w-xs"
          placeholder="Tìm kiếm theo chức vụ..."
          value={keyword}
          onValueChange={setKeyword}
          startContent={<Icon icon="mdi:magnify" className="text-default-400" />}
          isClearable
          onClear={() => setKeyword("")}
        />
        <Button className="w-full sm:w-auto" color="primary" onPress={openAdd} startContent={<Icon icon="mdi:plus" />}>
          Thêm cấu hình
        </Button>
      </div>

      <div className="hidden sm:block">
      <Table
        aria-label="Danh sách cấu hình phê duyệt"
        bottomContent={
          totalPages > 1 ? (
            <div className="flex w-full justify-center">
              <Pagination isCompact showControls showShadow color="primary" page={page} total={totalPages} onChange={setPage} />
            </div>
          ) : null
        }
      >
        <TableHeader>
          <TableColumn>STT</TableColumn>
          <TableColumn>CHỨC VỤ</TableColumn>
          <TableColumn>SỐ NGÀY TỐI ĐA</TableColumn>
          <TableColumn>HIỆU LỰC TỪ</TableColumn>
          <TableColumn>HIỆU LỰC ĐẾN</TableColumn>
          <TableColumn>TRẠNG THÁI</TableColumn>
          <TableColumn>HÀNH ĐỘNG</TableColumn>
        </TableHeader>
        <TableBody>
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full rounded" /></TableCell>
                  ))}
                </TableRow>
              ))
            : configs.length === 0
              ? (
                <TableRow>
                  <TableCell className="text-center text-default-400 py-8" colSpan={7}>
                    {keyword ? "Không tìm thấy kết quả" : "Chưa có cấu hình nào"}
                  </TableCell>
                </TableRow>
              )
              : configs.map((c, i) => (
                  <TableRow key={c.id}>
                    <TableCell>{(page - 1) * PAGE_SIZE + i + 1}</TableCell>
                    <TableCell className="font-medium">{positionLabel(c.militaryPosition, positions, c.militaryPositionName)}</TableCell>
                    <TableCell>{c.maxApprovalDays} ngày</TableCell>
                    <TableCell>{formatDate(c.effectiveFrom)}</TableCell>
                    <TableCell>{formatDate(c.effectiveTo)}</TableCell>
                    <TableCell>
                      <Chip size="sm" color={c.active ? "success" : "default"} variant="flat">
                        {c.active ? "Đang áp dụng" : "Tạm dừng"}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="flat" color={c.active ? "warning" : "success"} onPress={() => handleToggle(c.id)}>
                          {c.active ? "Tạm dừng" : "Kích hoạt"}
                        </Button>
                        <Button size="sm" variant="flat" onPress={() => openEdit(c)}>Sửa</Button>
                        <Button size="sm" variant="flat" color="danger" onPress={() => openDelete(c)}>Xóa</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
        </TableBody>
      </Table>
      </div>

      {/* Mobile card list */}
      <div className="sm:hidden flex flex-col gap-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-4 w-full rounded" />
            </Card>
          ))
        ) : configs.length === 0 ? (
          <p className="text-center text-default-400 py-8">
            {keyword ? "Không tìm thấy kết quả" : "Chưa có cấu hình nào"}
          </p>
        ) : (
          configs.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium truncate">
                  {positionLabel(c.militaryPosition, positions, c.militaryPositionName)}
                </p>
                <Chip size="sm" color={c.active ? "success" : "default"} variant="flat">
                  {c.active ? "Đang áp dụng" : "Tạm dừng"}
                </Chip>
              </div>
              <div className="mt-2 text-xs text-default-500 space-y-0.5">
                <p>Số ngày tối đa: {c.maxApprovalDays} ngày</p>
                <p>
                  Hiệu lực: {formatDate(c.effectiveFrom)} → {formatDate(c.effectiveTo)}
                </p>
              </div>
              <div className="mt-3 flex gap-2 flex-wrap">
                <Button size="sm" variant="flat" color={c.active ? "warning" : "success"} onPress={() => handleToggle(c.id)}>
                  {c.active ? "Tạm dừng" : "Kích hoạt"}
                </Button>
                <Button size="sm" variant="flat" onPress={() => openEdit(c)}>Sửa</Button>
                <Button size="sm" variant="flat" color="danger" onPress={() => openDelete(c)}>Xóa</Button>
              </div>
            </Card>
          ))
        )}
        {totalPages > 1 && (
          <div className="flex w-full justify-center pt-2">
            <Pagination isCompact showControls showShadow color="primary" page={page} total={totalPages} onChange={setPage} />
          </div>
        )}
      </div>

      <ConfigFormModal
        isOpen={formModal.isOpen}
        onOpenChange={formModal.onOpenChange}
        editing={editing}
        positions={positions}
        onSuccess={load}
      />
      <DeleteModal
        isOpen={deleteModal.isOpen}
        onOpenChange={deleteModal.onOpenChange}
        target={deleting}
        positions={positions}
        onSuccess={load}
      />
    </div>
  );
}
