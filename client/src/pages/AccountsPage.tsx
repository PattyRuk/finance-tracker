import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Account, AccountType } from "../types/account";
import {
  archiveAccount,
  createAccount,
  getAccounts,
} from "../services/accounts";

const accountTypes: AccountType[] = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "INCOME",
  "EXPENSE",
];

const typeLabels: Record<AccountType, string> = {
  ASSET: "Asset",
  LIABILITY: "Liability",
  EQUITY: "Equity",
  INCOME: "Income",
  EXPENSE: "Expense",
};

const typeClasses: Record<AccountType, string> = {
  ASSET: "bg-emerald-50 text-emerald-700",
  LIABILITY: "bg-rose-50 text-rose-700",
  EQUITY: "bg-violet-50 text-violet-700",
  INCOME: "bg-sky-50 text-sky-700",
  EXPENSE: "bg-amber-50 text-amber-700",
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("ASSET");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getAccounts()
      .then((data) => setAccounts(data))
      .catch((error: unknown) => setError(errorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Enter an account name.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const account = await createAccount({
        name: trimmedName,
        accountType,
      });

      setAccounts((current) =>
        [...current, account].sort((a, b) => a.name.localeCompare(b.name))
      );

      setName("");
      setAccountType("ASSET");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleArchive(account: Account) {
    const confirmed = window.confirm(`Archive "${account.name}"?`);

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await archiveAccount(account.id);

      setAccounts((current) =>
        current.filter((item) => item.id !== account.id)
      );
    } catch (error) {
      setError(errorMessage(error));
    }
  }

  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Accounts</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Manage the accounts used by your transactions, such as Chequing,
          Savings, and expense categories.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-slate-900">
          Add an account
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_200px_auto] md:items-end">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Account name
            <input
              className="rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/20"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Savings"
              required
            />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Account type
            <select
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/20"
              value={accountType}
              onChange={(event) =>
                setAccountType(event.target.value as AccountType)
              }
            >
              {accountTypes.map((type) => (
                <option key={type} value={type}>
                  {typeLabels[type]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Adding..." : "Add account"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Active accounts
          </h2>
        </div>

        {loading ? (
          <p className="px-5 py-8 text-sm text-slate-500">
            Loading accounts...
          </p>
        ) : accounts.length === 0 ? (
          <p className="px-5 py-8 text-sm text-slate-500">
            No active accounts yet. Add one above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {accounts.map((account) => (
                  <tr key={account.id}>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {account.name}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${typeClasses[account.accountType]}`}
                      >
                        {typeLabels[account.accountType]}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleArchive(account)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-700"
                      >
                        Archive
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
