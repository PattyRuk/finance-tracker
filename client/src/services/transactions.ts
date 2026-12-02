import { apiRequest } from "./api";
import type { Transaction } from "../types/transaction";

type TransactionListResponse = {
  data: Transaction[];
};

type TransactionResponse = {
  data: Transaction;
};

type CreateTransactionInput = {
  entryDate: string;
  description: string;
  reference?: string;
  lines: Array<{
    ledgerAccountId: string;
    debitCents: number;
    creditCents: number;
  }>;
};

export async function getTransactions() {
  const response = await apiRequest<TransactionListResponse>("/transactions");
  return response.data;
}

export async function createTransaction(input: CreateTransactionInput) {
  const response = await apiRequest<TransactionResponse>("/transactions", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function deleteTransaction(id: string) {
  await apiRequest<void>(`/transactions/${id}`, {
    method: "DELETE",
  });
}
