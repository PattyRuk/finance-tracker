import type { Account } from "./account";

export type Budget = {
  id: string;
  month: string;
  limitCents: number;
  actualCents: number;
  remainingCents: number;
  categoryAccount: Account;
};
