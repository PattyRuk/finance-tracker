import { apiRequest } from "./api";
import type { Account, AccountType } from "../types/account";

type AccountListResponse = {
  data: Account[];
};

type AccountResponse = {
  data: Account;
};

export async function getAccounts() {
  const response = await apiRequest<AccountListResponse>("/accounts");
  return response.data;
}

export async function createAccount(input: {
  name: string;
  accountType: AccountType;
}) {
  const response = await apiRequest<AccountResponse>("/accounts", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function archiveAccount(id: string) {
  await apiRequest<void>(`/accounts/${id}`, {
    method: "DELETE",
  });
}
