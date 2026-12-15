import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { PiggyBank } from "lucide-react";
import type { Account } from "../types/account";
import type { Budget } from "../types/budget";
import { getAccounts } from "../services/accounts";
import {
  createBudget,
  deleteBudget,
  getBudgets,
  updateBudget,
} from "../services/budgets";
import { dollarsToCents, formatCents } from "../utils/format";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/20";

function currentMonth() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  return `${now.getFullYear()}-${month}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function BudgetsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [month, setMonth] = useState(() => currentMonth());
  const [categoryAccountId, setCategoryAccountId] = useState("");
  const [limit, setLimit] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editLimit, setEditLimit] = useState("");
  const [savingId, setSavingId] = useState("");
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    getAccounts()
      .then((data) => setAccounts(data))
      .catch((error: unknown) => setError(errorMessage(error)));
  }, []);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");
    setBudgets([]);
    setEditingId("");

    getBudgets(month)
      .then((data) => {
        if (!cancelled) {
          setBudgets(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setError(errorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [month]);

  const expenseAccounts = accounts.filter(
    (account) => account.accountType === "EXPENSE"
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!categoryAccountId) {
      setError("Choose an expense category.");
      return;
    }

    const limitCents = dollarsToCents(limit);

    if (limitCents === null || limitCents <= 0) {
      setError("Enter a positive budget limit.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const budget = await createBudget({
        categoryAccountId,
        month,
        limitCents,
      });

      setBudgets((current) =>
        [...current, budget].sort((a, b) =>
          a.categoryAccount.name.localeCompare(b.categoryAccount.name)
        )
      );

      setCategoryAccountId("");
      setLimit("");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function startEditing(budget: Budget) {
    setEditingId(budget.id);
    setEditLimit((budget.limitCents / 100).toFixed(2));
    setError("");
  }

  async function handleSaveLimit(budget: Budget) {
    const limitCents = dollarsToCents(editLimit);

    if (limitCents === null || limitCents <= 0) {
      setError("Enter a positive budget limit.");
      return;
    }

    setError("");
    setSavingId(budget.id);

    try {
      const updated = await updateBudget(budget.id, limitCents);

      setBudgets((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );

      setEditingId("");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSavingId("");
    }
  }

  async function handleDelete(budget: Budget) {
    const confirmed = window.confirm(
      `Delete the ${budget.categoryAccount.name} budget for ${budget.month}?`
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setDeletingId(budget.id);

    try {
      await deleteBudget(budget.id);

      setBudgets((current) =>
        current.filter((item) => item.id !== budget.id)
      );

      if (editingId === budget.id) {
        setEditingId("");
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            Planning
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Budgets
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            Set monthly spending limits for expense categories.
          </p>
        </div>

        <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
          Month
          <input
            className={inputClass}
            type="month"
            value={month}
            onChange={(event) => {
              if (event.target.value) {
                setMonth(event.target.value);
              }
            }}
          />
        </label>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          Add a budget
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_200px_auto] md:items-end">
          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Category
            <select
              className={inputClass}
              value={categoryAccountId}
              onChange={(event) => setCategoryAccountId(event.target.value)}
              required
            >
              <option value="">Choose an expense category</option>
              {expenseAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Monthly limit
            <input
              className={inputClass}
              type="number"
              min="0.01"
              step="0.01"
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
              placeholder="0.00"
              required
            />
          </label>

          <button
            type="submit"
            disabled={submitting || expenseAccounts.length === 0}
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-500 dark:hover:bg-emerald-400"
          >
            {submitting ? "Adding..." : "Add budget"}
          </button>
        </div>

        {accounts.length > 0 && expenseAccounts.length === 0 && (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Add an active expense account on the Accounts page before creating a
            budget.
          </p>
        )}
      </form>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          Budgets for {month}
        </h2>
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {budgets.length} total
        </span>
      </div>

      {loading ? (
        <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Loading budgets...
        </p>
      ) : budgets.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <PiggyBank className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm font-medium text-slate-900 dark:text-white">
            No budgets for this month
          </p>
          <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Create a monthly limit for an expense category to track spending.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {budgets.map((budget) => {
            const percentUsed =
              budget.limitCents > 0
                ? Math.min(
                    Math.max(
                      (budget.actualCents / budget.limitCents) * 100,
                      0
                    ),
                    100
                  )
                : 0;

            const isOverBudget = budget.remainingCents < 0;

            const barClass = isOverBudget
              ? "bg-rose-500"
              : percentUsed >= 80
                ? "bg-amber-500"
                : "bg-emerald-500";

            return (
              <article
                key={budget.id}
                className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {budget.categoryAccount.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
                      {budget.month}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(budget)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
                    >
                      Edit limit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(budget)}
                      disabled={deletingId === budget.id}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                    >
                      {deletingId === budget.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>

                {editingId === budget.id && (
                  <div className="mt-4 flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
                    <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                      New limit
                      <input
                        className={`${inputClass} w-36`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={editLimit}
                        onChange={(event) => setEditLimit(event.target.value)}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => handleSaveLimit(budget)}
                      disabled={savingId === budget.id}
                      className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-500 dark:hover:bg-emerald-400"
                    >
                      {savingId === budget.id ? "Saving..." : "Save"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingId("")}
                      className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <dl className="mt-5 grid grid-cols-3 gap-3">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Limit
                    </dt>
                    <dd className="mt-1.5 text-lg font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
                      {formatCents(budget.limitCents)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Spent
                    </dt>
                    <dd className="mt-1.5 text-lg font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
                      {formatCents(budget.actualCents)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Remaining
                    </dt>
                    <dd
                      className={`mt-1.5 text-lg font-semibold tracking-tight tabular-nums ${
                        isOverBudget
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {formatCents(budget.remainingCents)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${barClass}`}
                    style={{ width: `${percentUsed}%` }}
                  />
                </div>

                <p
                  className={`mt-2 text-sm font-medium ${
                    isOverBudget
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {isOverBudget
                    ? `Over by ${formatCents(Math.abs(budget.remainingCents))}`
                    : `${formatCents(budget.remainingCents)} remaining`}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
