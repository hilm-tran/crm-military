import { useCallback, useMemo } from "react";

import { apiClient } from "@/lib/api-client";

export type DashboardPeriod = "DAY" | "WEEK" | "MONTH" | "YEAR";

export interface DashboardSummary {
  totalPersonnel: number;
  inUnitCount: number;
  outUnitCount: number;
}

export interface GateTrafficUnitItem {
  unitCode: string;
  unitName: string;
  outCount: number;
  inCount: number;
}

export interface GateTraffic {
  period: DashboardPeriod;
  from: string;
  to: string;
  totalOut: number;
  totalIn: number;
  items: GateTrafficUnitItem[];
}

export const useDashboard = () => {
  const getSummary = useCallback(async () => {
    const res = await apiClient.get<DashboardSummary>("/api/dashboard/summary");

    return ((res as any)?.data ?? res) as DashboardSummary;
  }, []);

  const getGateTraffic = useCallback(async (period: DashboardPeriod) => {
    const res = await apiClient.get<GateTraffic>(
      `/api/dashboard/gate-traffic?period=${period}`,
    );

    return ((res as any)?.data ?? res) as GateTraffic;
  }, []);

  return useMemo(
    () => ({ getSummary, getGateTraffic }),
    [getSummary, getGateTraffic],
  );
};
