export type CategorySummaryItem = {
  categoryAccountId: string;
  categoryName: string;
  actualCents: number;
};

export type CashFlowItem = {
  month: string;
  incomeCents: number;
  expenseCents: number;
  netCents: number;
};
