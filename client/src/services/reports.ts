import { apiRequest, downloadFile } from "./api";
import type { CashFlowItem, CategorySummaryItem } from "../types/report";

type CategorySummaryResponse = {
  data: CategorySummaryItem[];
};

type CashFlowResponse = {
  data: CashFlowItem[];
};

export async function getCategorySummary(month: string) {
  const query = new URLSearchParams({ month });

  const response = await apiRequest<CategorySummaryResponse>(
    `/reports/category-summary?${query.toString()}`
  );

  return response.data;
}

export async function getCashFlow(from: string, to: string) {
  const query = new URLSearchParams({ from, to });

  const response = await apiRequest<CashFlowResponse>(
    `/reports/cash-flow?${query.toString()}`
  );

  return response.data;
}

export async function downloadTransactionsCsv(from: string, to: string) {
  const query = new URLSearchParams({ from, to });

  await downloadFile(
    `/reports/transactions.csv?${query.toString()}`,
    "transactions.csv"
  );
}
