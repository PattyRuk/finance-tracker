import { useEffect, useState } from "react";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react";
import type { DashboardSummary } from "../types/dashboard";
import type { CategorySummaryItem } from "../types/report";
import type { RecurringBill } from "../types/recurringBill";
import { getDashboardSummary } from "../services/dashboard";
import { getCategorySummary } from "../services/reports";
import { getRecurringBills } from "../services/recurringBills";
import { formatCents, formatDate } from "../utils/format";

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/20";

const chartColors = ["#10B981", "#3B82F6", "#6366F1", "#F59E0B", "#EC4899"];

function dateInputValue(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

function firstDayOfMonth() {
  const now = new Date();
  return dateInputValue(new Date(now.getFullYear(), now.getMonth(), 1));
}

function today() {
  return dateInputValue(new Date());
}

function monthLabel(value: string) {
  const [year, month] = value.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-CA", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function daysUntilDue(value: string) {
  const dueDate = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  return Math.round((dueDate.getTime() - todayUtc) / 86_400_000);
}

function dueLabel(days: number) {
  if (days < 0) {
    const count = Math.abs(days);
    return `${count} day${count === 1 ? "" : "s"} overdue`;
  }

  if (days === 0) {
    return "Due today";
  }

  return `Due in ${days} day${days === 1 ? "" : "s"}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function DashboardPage() {
  const [from, setFrom] = useState(() => firstDayOfMonth());
  const [to, setTo] = useState(() => today());

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  const [categorySummary, setCategorySummary] = useState<CategorySummaryItem[]>(
    []
  );
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");

  const [bills, setBills] = useState<RecurringBill[]>([]);
  const [billsLoading, setBillsLoading] = useState(true);
  const [billsError, setBillsError] = useState("");

  const selectedMonth = from ? from.slice(0, 7) : "";

  useEffect(() => {
    if (!from || !to) {
      setSummary(null);
      setSummaryError("Choose both a start and end date.");
      setSummaryLoading(false);
      return;
    }

    if (from > to) {
      setSummary(null);
      setSummaryError("The From date must be on or before the To date.");
      setSummaryLoading(false);
      return;
    }

    let cancelled = false;

    setSummaryLoading(true);
    setSummaryError("");

    getDashboardSummary(from, to)
      .then((data) => {
        if (!cancelled) {
          setSummary(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSummaryError(errorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSummaryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [from, to]);

  useEffect(() => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(selectedMonth)) {
      setCategorySummary([]);
      setCategoryError("Choose a valid From date to load category spending.");
      setCategoryLoading(false);
      return;
    }

    let cancelled = false;

    setCategoryLoading(true);
    setCategoryError("");

    getCategorySummary(selectedMonth)
      .then((data) => {
        if (!cancelled) {
          setCategorySummary(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setCategoryError(errorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCategoryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMonth]);

  useEffect(() => {
    let cancelled = false;

    setBillsLoading(true);
    setBillsError("");

    getRecurringBills(true)
      .then((data) => {
        if (!cancelled) {
          setBills(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setBillsError(errorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBillsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const categoryData = categorySummary
    .filter((item) => item.actualCents > 0)
    .map((item) => ({
      name: item.categoryName,
      value: item.actualCents / 100,
      cents: item.actualCents,
    }));

  const totalSpentCents = categoryData.reduce(
    (sum, item) => sum + item.cents,
    0
  );

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            Overview
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            A summary of income, expenses, recent activity, and upcoming bills.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            From
            <input
              className={inputClass}
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            To
            <input
              className={inputClass}
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </label>
        </div>
      </div>

      {summaryError && (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {summaryError}
        </p>
      )}

      {summaryLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : summary ? (
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Income
                </p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
                  {formatCents(summary.incomeCents)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Total posted income for the selected period
            </p>
          </article>

          <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Expenses
                </p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
                  {formatCents(summary.expenseCents)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <ArrowDownRight className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Total posted expenses for the selected period
            </p>
          </article>

          <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Net movement
                </p>
                <p
                  className={`mt-3 text-3xl font-semibold tracking-tight tabular-nums ${
                    summary.netCents >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {formatCents(summary.netCents)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Income minus expenses
            </p>
          </article>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Spending by category
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {selectedMonth
                  ? `Posted expenses for ${monthLabel(selectedMonth)}.`
                  : "Choose a valid From date to see category spending."}
              </p>
            </div>
          </div>

          {categoryError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {categoryError}
            </p>
          )}

          {categoryLoading ? (
            <div className="flex h-72 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Loading chart...
            </div>
          ) : categoryData.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No expense activity
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Posted expense transactions will appear here.
              </p>
            </div>
          ) : (
            <div className="relative h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="60%"
                    outerRadius="85%"
                    paddingAngle={2}
                    stroke="none"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={chartColors[index % chartColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) =>
                      formatCents(Math.round(Number(value ?? 0) * 100))
                    }
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#e2e8f0",
                      boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                    }}
                  />
                  <Legend verticalAlign="bottom" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-8">
                <div className="text-center">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Total spent
                  </p>
                  <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
                    {formatCents(totalSpentCents)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </article>

        <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              Upcoming bills
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Active recurring bills sorted by next due date.
            </p>
          </div>

          {billsError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {billsError}
            </p>
          )}

          {billsLoading ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Loading bills...
            </p>
          ) : bills.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No active recurring bills
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add a bill to see upcoming due dates here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {bills.slice(0, 5).map((bill) => {
                const days = daysUntilDue(bill.nextDueDate);
                const isOverdue = days < 0;
                const dueSoon = days >= 0 && days <= 7;

                const statusClass = isOverdue
                  ? "bg-rose-50 text-rose-700 ring-rose-600/10 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-400/20"
                  : dueSoon
                    ? "bg-amber-50 text-amber-700 ring-amber-600/10 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-400/20"
                    : "bg-emerald-50 text-emerald-700 ring-emerald-600/10 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-400/20";

                return (
                  <li
                    key={bill.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {bill.name}
                      </p>
                      <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
                        {formatDate(bill.nextDueDate)} • {formatCents(bill.amountCents)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusClass}`}
                    >
                      {dueLabel(days)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            Recent transactions
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            The latest posted activity in the selected period.
          </p>
        </div>

        {summaryLoading ? (
          <p className="px-5 py-8 text-sm text-slate-500 dark:text-slate-400">
            Loading transactions...
          </p>
        ) : summary && summary.recentTransactions.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {summary.recentTransactions.map((transaction) => {
              const total = transaction.lines.reduce(
                (sum, line) => sum + line.debitCents,
                0
              );

              return (
                <li
                  key={transaction.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white">
                      {transaction.description}
                    </p>
                    <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDate(transaction.entryDate)}
                      {transaction.reference ? ` • ${transaction.reference}` : ""}
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCents(total)}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No transactions in this period
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try a different date range or add a transaction.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
