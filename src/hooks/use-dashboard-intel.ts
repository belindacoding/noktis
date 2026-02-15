"use client";

import { useQuery } from "@tanstack/react-query";
import type { DashboardIntel } from "@/lib/ai/dashboard-intel";

export type DashboardIntelData = DashboardIntel & { cached: boolean };

export function useDashboardIntel(accountId?: string) {
  return useQuery<DashboardIntelData>({
    queryKey: ["dashboard-intel", accountId ?? "all"],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (accountId) params.set("accountId", accountId);
      const url = `/api/ai/dashboard-intel${params.toString() ? `?${params}` : ""}`;

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("Failed to fetch dashboard intelligence");
      }
      const json = await res.json();
      return json.data;
    },
    staleTime: 5 * 60 * 1000, // 5 min
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
