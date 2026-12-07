import { useEffect, useState } from "react";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { DashboardSummary } from "../types/dashboard";
import type { CategorySummaryItem } from "../types/report";
import type { RecurringBill } from "../types/recurringBill";
import { getDashboardSummary } from "../services/dashboard";
import { getCategorySummary } from "../services/reports";
import { getRecurringBills } from "../services/recurringBills";
import { formatCents, formatDate } from "../utils/format";

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/20";

const chartColors = [
  "#0f172a",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
];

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

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            A summary of income, expenses, recent activity, and upcoming bills.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            From
            <input
              className={inputClass}
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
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
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {summaryError}
        </p>
      )}

      {summaryLoading ? (
        <p className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm">
          Loading summary...
        </p>
      ) : summary ? (
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Income</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              {formatCents(summary.incomeCents)}
            </p>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Expenses</p>
            <p className="mt-2 text-2xl font-bold text-rose-700">
              {formatCents(summary.expenseCents)}
            </p>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Net movement</p>
            <p
              className={`mt-2 text-2xl font-bold ${
                summary.netCents >= 0 ? "text-slate-900" : "text-rose-700"
              }`}
            >
              {formatCents(summary.netCents)}
            </p>
          </article>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Spending by category
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {selectedMonth
                ? `Posted expenses for ${monthLabel(selectedMonth)}.`
                : "Choose a valid From date to see category spending."}
            </p>
          </div>

          {categoryError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {categoryError}
            </p>
          )}

          {categoryLoading ? (
            <p className="text-sm text-slate-500">Loading chart...</p>
          ) : categoryData.length === 0 ? (
            <p className="text-sm text-slate-500">
              No expense activity for this month.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={100}
                    label={(entry) => String(entry.name)}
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
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Upcoming bills
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Active recurring bills sorted by next due date.
            </p>
          </div>

          {billsError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {billsError}
            </p>
          )}

          {billsLoading ? (
            <p className="text-sm text-slate-500">Loading bills...</p>
          ) : bills.length === 0 ? (
            <p className="text-sm text-slate-500">
              No active recurring bills.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {bills.slice(0, 5).map((bill) => {
                const days = daysUntilDue(bill.nextDueDate);
                const isOverdue = days < 0;
                const dueSoon = days >= 0 && days <= 7;

                const statusClass = isOverdue
                  ? "bg-rose-50 text-rose-700"
                  : dueSoon
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700";

                return (
                  <li
                    key={bill.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{bill.name}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {formatDate(bill.nextDueDate)} •{" "}
                        {formatCents(bill.amountCents)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}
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

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Recent transactions
          </h2>
        </div>

        {summaryLoading ? (
          <p className="px-5 py-8 text-sm text-slate-500">
            Loading transactions...
          </p>
        ) : summary && summary.recentTransactions.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {summary.recentTransactions.map((transaction) => {
              const total = transaction.lines.reduce(
                (sum, line) => sum + line.debitCents,
                0
              );

              return (
                <li
                  key={transaction.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {transaction.description}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatDate(transaction.entryDate)}
                      {transaction.reference
                        ? ` • ${transaction.reference}`
                        : ""}
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-slate-900">
                    {formatCents(total)}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-5 py-8 text-sm text-slate-500">
            No transactions in this period.
          </p>
        )}
      </div>
    </section>
  );
}
