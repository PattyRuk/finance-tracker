export type AccountType =
  | "ASSET"
  | "LIABILITY"
  | "EQUITY"
  | "INCOME"
  | "EXPENSE";

export type Account = {
  id: string;
  name: string;
  accountType: AccountType;
  isActive: boolean;
};
