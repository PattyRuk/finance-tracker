import type { Account } from "./account";

export type BillFrequency =
  | "WEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "YEARLY";

export type RecurringBill = {
  id: string;
  name: string;
  amountCents: number;
  frequency: BillFrequency;
  nextDueDate: string;
  isActive: boolean;
  expenseAccount: Account;
  paymentAccount: Account;
};
