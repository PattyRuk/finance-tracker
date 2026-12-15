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
  ASSET:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/10 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-400/20",
  LIABILITY:
    "bg-rose-50 text-rose-700 ring-rose-600/10 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-400/20",
  EQUITY:
    "bg-violet-50 text-violet-700 ring-violet-600/10 dark:bg-violet-950/40 dark:text-violet-300 dark:ring-violet-400/20",
  INCOME:
    "bg-sky-50 text-sky-700 ring-sky-600/10 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-400/20",
  EXPENSE:
    "bg-amber-50 text-amber-700 ring-amber-600/10 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-400/20",
};

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/20";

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
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          Ledger
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Accounts
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Manage the accounts used by your transactions, such as Chequing,
          Savings, and expense categories.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          Add an account
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Account name
            <input
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Savings"
              required
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Account type
            <select
              className={inputClass}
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
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-500 dark:hover:bg-emerald-400"
          >
            {submitting ? "Adding..." : "Add account"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            Active accounts
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Accounts available when creating transactions and budgets.
          </p>
        </div>

        {loading ? (
          <p className="px-5 py-8 text-sm text-slate-500 dark:text-slate-400">
            Loading accounts...
          </p>
        ) : accounts.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No active accounts yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Add your first account above to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-950/40">
                <tr>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Name
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Type
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {accounts.map((account) => (
                  <tr
                    key={account.id}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                      {account.name}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${typeClasses[account.accountType]}`}
                      >
                        {typeLabels[account.accountType]}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleArchive(account)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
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
