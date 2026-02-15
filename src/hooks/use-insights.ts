"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AiInsight } from "@/types";

export function useInsights() {
  return useQuery<AiInsight[]>({
    queryKey: ["insights"],
    queryFn: async () => {
      const res = await fetch("/api/ai/insights");
      if (!res.ok) throw new Error("Failed to fetch insights");
      const json = await res.json();
      return json.data;
    },
  });
}

export function useGenerateInsights() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { type: "weekly" | "patterns"; accountId?: string }) => {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error ?? "Failed to generate insights");
      }
      const json = await res.json();
      return json.data as AiInsight[];
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["insights"] });
      toast.success(`Generated ${data.length} insight${data.length === 1 ? "" : "s"}`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateInsight() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { insightId: string; action: "read" | "dismiss" }) => {
      const res = await fetch("/api/ai/insights", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error ?? "Failed to update insight");
      }
      const json = await res.json();
      return json.data as AiInsight;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["insights"] });
    },
  });
}
