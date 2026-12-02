import type { Transaction } from "./transaction";

export type DashboardSummary = {
  incomeCents: number;
  expenseCents: number;
  netCents: number;
  recentTransactions: Transaction[];
};
