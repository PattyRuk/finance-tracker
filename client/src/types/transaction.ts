export type TransactionLine = {
  id: string;
  ledgerAccountId: string;
  debitCents: number;
  creditCents: number;
  memo: string | null;
};

export type Transaction = {
  id: string;
  entryDate: string;
  description: string;
  reference: string | null;
  status: string;
  createdAt: string;
  lines: TransactionLine[];
};
