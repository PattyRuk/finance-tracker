import { apiRequest } from "./api";
import type { DashboardSummary } from "../types/dashboard";

type DashboardResponse = {
  data: DashboardSummary;
};

export async function getDashboardSummary(from: string, to: string) {
  const query = new URLSearchParams({ from, to });

  const response = await apiRequest<DashboardResponse>(
    `/dashboard/summary?${query.toString()}`
  );

  return response.data;
}
