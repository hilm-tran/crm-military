"use client";

import { Card, Select, SelectItem, Skeleton } from "@heroui/react";
import { Icon } from "@iconify/react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  DashboardPeriod,
  DashboardSummary,
  GateTraffic,
  useDashboard,
} from "@/hooks/use-dashboard";
import { useLeaveRequest } from "@/hooks/use-leave-request";

const PERIOD_OPTIONS: { key: DashboardPeriod; label: string }[] = [
  { key: "YEAR", label: "Năm nay" },
  { key: "MONTH", label: "Tháng này" },
  { key: "WEEK", label: "Tuần này" },
  { key: "DAY", label: "Hôm nay" },
];

export default function DashboardPage() {
  const { getSummary, getGateTraffic } = useDashboard();
  const { getPendingLeaveRequests } = useLeaveRequest();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [pendingLeaveRequests, setPendingLeaveRequests] = useState(0);
  const [traffic, setTraffic] = useState<GateTraffic | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isChartLoading, setIsChartLoading] = useState(true);
  const [period, setPeriod] = useState<DashboardPeriod>("MONTH");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setIsLoading(true);
      const [summaryRes, pendingRes] = await Promise.allSettled([
        getSummary(),
        getPendingLeaveRequests(),
      ]);

      if (cancelled) return;
      if (summaryRes.status === "fulfilled") setSummary(summaryRes.value);
      else
        console.error("Failed to fetch dashboard summary:", summaryRes.reason);
      if (pendingRes.status === "fulfilled") {
        setPendingLeaveRequests(
          (pendingRes.value as any)?.data?.totalElements ?? 0,
        );
      }
      setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [getSummary, getPendingLeaveRequests]);

  useEffect(() => {
    let cancelled = false;

    setIsChartLoading(true);
    getGateTraffic(period)
      .then((res) => {
        if (!cancelled) setTraffic(res);
      })
      .catch((error) => {
        console.error("Failed to fetch gate traffic:", error);
        if (!cancelled) setTraffic(null);
      })
      .finally(() => {
        if (!cancelled) setIsChartLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [getGateTraffic, period]);

  const totalSoldiers = summary?.totalPersonnel ?? 0;
  const inBarracks = summary?.inUnitCount ?? 0;
  const outBarracks = summary?.outUnitCount ?? 0;

  const chartData = useMemo(
    () =>
      (traffic?.items ?? []).map((item) => ({
        unit: item.unitName || item.unitCode,
        ra: item.outCount,
        vao: item.inCount,
      })),
    [traffic],
  );

  const StatCard = ({
    label,
    value,
    icon,
    color,
    description,
  }: {
    label: string;
    value: number;
    icon: string;
    color: "primary" | "secondary";
    description?: string;
  }) => (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-default-500 mb-2">{label}</p>
          {isLoading ? (
            <Skeleton className="w-16 h-8 rounded" />
          ) : (
            <h2 className="text-3xl font-bold text-foreground">{value}</h2>
          )}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
            color === "primary"
              ? "bg-primary-100 text-primary-600"
              : "bg-secondary-100 text-secondary-600"
          }`}
        >
          <Icon className="text-xl" icon={icon} />
        </div>
      </div>
      {description && (
        <p className="text-xs text-default-400 mt-3">{description}</p>
      )}
    </Card>
  );

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-default-500">
          Tổng quan quân số &amp; nghỉ phép
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          color="primary"
          description="Tổng số quân nhân trong hệ thống"
          icon="mdi:shield-account-outline"
          label="Tổng quân nhân"
          value={totalSoldiers}
        />

        {/* Card trong/ngoài doanh trại */}
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <p className="text-sm text-default-500 mb-2">Quân số doanh trại</p>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-success-100 text-success-600">
              <Icon className="text-xl" icon="mdi:home-group" />
            </div>
          </div>
          <div className="flex items-end gap-8">
            <div>
              <p className="text-xs text-default-400">Trong doanh trại</p>
              {isLoading ? (
                <Skeleton className="w-12 h-8 rounded mt-1" />
              ) : (
                <h2 className="text-3xl font-bold text-success-600">
                  {inBarracks}
                </h2>
              )}
            </div>
            <div>
              <p className="text-xs text-default-400">Ngoài doanh trại</p>
              {isLoading ? (
                <Skeleton className="w-12 h-8 rounded mt-1" />
              ) : (
                <h2 className="text-3xl font-bold text-warning-600">
                  {outBarracks}
                </h2>
              )}
            </div>
          </div>
        </Card>

        <StatCard
          color="secondary"
          description="Số yêu cầu nghỉ phép đang chờ bạn xử lý"
          icon="mdi:file-clock-outline"
          label="Yêu cầu chờ duyệt"
          value={pendingLeaveRequests}
        />
      </div>

      {/* Biểu đồ thống kê số lượt ra vào */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Thống kê số lượt ra vào
            </h2>
            <p className="text-xs text-default-400">
              Lượt quân nhân ra/vào cổng đã được chấp thuận, theo đơn vị
              {traffic &&
                ` · Tổng: ${traffic.totalOut} lượt ra, ${traffic.totalIn} lượt vào`}
            </p>
          </div>
          <Select
            aria-label="Khoảng thời gian"
            className="w-full sm:w-40"
            selectedKeys={new Set([period])}
            size="sm"
            variant="bordered"
            onSelectionChange={(keys) =>
              setPeriod((Array.from(keys)[0] as DashboardPeriod) ?? "MONTH")
            }
          >
            {PERIOD_OPTIONS.map((opt) => (
              <SelectItem key={opt.key}>{opt.label}</SelectItem>
            ))}
          </Select>
        </div>

        <div className="h-80 w-full">
          {isChartLoading ? (
            <Skeleton className="h-full w-full rounded-lg" />
          ) : chartData.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-default-400">
              <Icon className="text-4xl" icon="mdi:chart-bar" />
              <p className="text-sm">Chưa có lượt ra/vào trong khoảng này</p>
            </div>
          ) : (
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="unit" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="ra"
                  fill="#f59e0b"
                  name="Lượt ra"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="vao"
                  fill="#16a34a"
                  name="Lượt vào"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
