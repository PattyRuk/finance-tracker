import { apiRequest } from "./api";
import type { BillFrequency, RecurringBill } from "../types/recurringBill";

type RecurringBillListResponse = {
  data: RecurringBill[];
};

type RecurringBillResponse = {
  data: RecurringBill;
};

type RecurringBillInput = {
  name: string;
  expenseAccountId: string;
  paymentAccountId: string;
  amountCents: number;
  frequency: BillFrequency;
  nextDueDate: string;
  isActive: boolean;
};

export async function getRecurringBills(active?: boolean) {
  const query = active === undefined ? "" : `?active=${active}`;

  const response = await apiRequest<RecurringBillListResponse>(
    `/recurring-bills${query}`
  );

  return response.data;
}

export async function getRecurringBill(id: string) {
  const response = await apiRequest<RecurringBillResponse>(
    `/recurring-bills/${id}`
  );

  return response.data;
}

export async function createRecurringBill(input: RecurringBillInput) {
  const response = await apiRequest<RecurringBillResponse>("/recurring-bills", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function updateRecurringBill(
  id: string,
  input: RecurringBillInput
) {
  const response = await apiRequest<RecurringBillResponse>(
    `/recurring-bills/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );

  return response.data;
}

export async function deactivateRecurringBill(id: string) {
  await apiRequest<void>(`/recurring-bills/${id}`, {
    method: "DELETE",
  });
}
