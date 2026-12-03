import { apiRequest } from "./api";
import type { Budget } from "../types/budget";

type BudgetListResponse = {
  data: Budget[];
};

type BudgetResponse = {
  data: Budget;
};

type CreateBudgetInput = {
  categoryAccountId: string;
  month: string;
  limitCents: number;
};

export async function getBudgets(month: string) {
  const query = new URLSearchParams({ month });

  const response = await apiRequest<BudgetListResponse>(
    `/budgets?${query.toString()}`
  );

  return response.data;
}

export async function createBudget(input: CreateBudgetInput) {
  const response = await apiRequest<BudgetResponse>("/budgets", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function updateBudget(id: string, limitCents: number) {
  const response = await apiRequest<BudgetResponse>(`/budgets/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ limitCents }),
  });

  return response.data;
}

export async function deleteBudget(id: string) {
  await apiRequest<void>(`/budgets/${id}`, {
    method: "DELETE",
  });
}
