import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CashFlowItem, CategorySummaryItem } from "../types/report";
import {
  downloadTransactionsCsv,
  getCashFlow,
  getCategorySummary,
} from "../services/reports";
import { formatCents } from "../utils/format";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/20";

const chartColors = ["#10B981", "#3B82F6", "#6366F1", "#F59E0B", "#EC4899"];

function currentMonth() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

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
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function ReportsPage() {
  const [month, setMonth] = useState(() => currentMonth());
  const [from, setFrom] = useState(() => firstDayOfMonth());
  const [to, setTo] = useState(() => today());

  const [categorySummary, setCategorySummary] = useState<CategorySummaryItem[]>(
    []
  );
  const [cashFlow, setCashFlow] = useState<CashFlowItem[]>([]);

  const [categoryLoading, setCategoryLoading] = useState(true);
  const [cashFlowLoading, setCashFlowLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [cashFlowError, setCashFlowError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    setCategoryLoading(true);
    setCategoryError("");

    getCategorySummary(month)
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
  }, [month]);

  useEffect(() => {
    if (!from || !to) {
      setCashFlow([]);
      setCashFlowError("Choose both a start and end date.");
      setCashFlowLoading(false);
      return;
    }

    if (from > to) {
      setCashFlow([]);
      setCashFlowError("The From date must be on or before the To date.");
      setCashFlowLoading(false);
      return;
    }

    let cancelled = false;

    setCashFlowLoading(true);
    setCashFlowError("");

    getCashFlow(from, to)
      .then((data) => {
        if (!cancelled) {
          setCashFlow(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setCashFlowError(errorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCashFlowLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [from, to]);

  async function handleDownload() {
    if (!from || !to || from > to) {
      setDownloadError("Choose a valid date range before downloading.");
      return;
    }

    setDownloadError("");
    setDownloading(true);

    try {
      await downloadTransactionsCsv(from, to);
    } catch (error) {
      setDownloadError(errorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  const categoryData = categorySummary
    .filter((item) => item.actualCents > 0)
    .map((item) => ({
      name: item.categoryName,
      value: item.actualCents / 100,
      cents: item.actualCents,
    }));

  const cashFlowData = cashFlow.map((item) => ({
    month: monthLabel(item.month),
    Income: item.incomeCents / 100,
    Expenses: item.expenseCents / 100,
  }));

  const tooltipStyle = {
    borderRadius: "12px",
    borderColor: "#e2e8f0",
    boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
  };

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          Insights
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Reports
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Review spending by category, compare income and expenses, and export
          transactions.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Spending by category
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Posted expense totals for the selected month.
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

          {categoryError && (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {categoryError}
            </p>
          )}

          {categoryLoading ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              Loading category report...
            </p>
          ) : categoryData.length === 0 ? (
            <div className="mt-6 flex h-72 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No expense activity
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                No posted expenses for this month.
              </p>
            </div>
          ) : (
            <div className="mt-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={110}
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
                    contentStyle={tooltipStyle}
                  />
                  <Legend verticalAlign="bottom" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {!categoryLoading && categorySummary.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-950/40">
                  <tr>
                    <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Category
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Spent
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categorySummary.map((item) => (
                    <tr key={item.categoryAccountId}>
                      <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">
                        {item.categoryName}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium text-slate-900 tabular-nums dark:text-slate-100">
                        {formatCents(item.actualCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Cash flow
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Monthly income and expenses for the selected range.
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

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {downloading ? "Downloading..." : "Download CSV"}
            </button>
          </div>

          {downloadError && (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {downloadError}
            </p>
          )}

          {cashFlowError && (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {cashFlowError}
            </p>
          )}

          {cashFlowLoading ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              Loading cash flow...
            </p>
          ) : cashFlowData.length === 0 ? (
            <div className="mt-6 flex h-72 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No cash flow data
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                No posted transactions in this period.
              </p>
            </div>
          ) : (
            <div className="mt-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashFlowData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 12 }} />
                  <Tooltip
                    formatter={(value) =>
                      formatCents(Math.round(Number(value ?? 0) * 100))
                    }
                    contentStyle={tooltipStyle}
                  />
                  <Legend />
                  <Bar dataKey="Income" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Expenses" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {!cashFlowLoading && cashFlow.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-950/40">
                  <tr>
                    <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Month
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Income
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Expenses
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Net
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cashFlow.map((item) => (
                    <tr key={item.month}>
                      <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">
                        {item.month}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium text-slate-900 tabular-nums dark:text-slate-100">
                        {formatCents(item.incomeCents)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium text-slate-900 tabular-nums dark:text-slate-100">
                        {formatCents(item.expenseCents)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-medium tabular-nums ${
                          item.netCents >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatCents(item.netCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
