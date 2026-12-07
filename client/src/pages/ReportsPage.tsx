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

  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Review spending by category, compare income and expenses, and export
          transactions.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Spending by category
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Posted expense totals for the selected month.
              </p>
            </div>

            <label className="grid gap-1 text-sm font-medium text-slate-700">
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
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {categoryError}
            </p>
          )}

          {categoryLoading ? (
            <p className="mt-6 text-sm text-slate-500">
              Loading category report...
            </p>
          ) : categoryData.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No expense activity for this month.
            </p>
          ) : (
            <div className="mt-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={110}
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

          {!categoryLoading && categorySummary.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Category</th>
                    <th className="px-3 py-2 text-right font-medium">Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categorySummary.map((item) => (
                    <tr key={item.categoryAccountId}>
                      <td className="px-3 py-2 text-slate-700">
                        {item.categoryName}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-slate-900">
                        {formatCents(item.actualCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Cash flow
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Monthly income and expenses for the selected range.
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

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {downloading ? "Downloading..." : "Download CSV"}
            </button>
          </div>

          {downloadError && (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {downloadError}
            </p>
          )}

          {cashFlowError && (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {cashFlowError}
            </p>
          )}

          {cashFlowLoading ? (
            <p className="mt-6 text-sm text-slate-500">Loading cash flow...</p>
          ) : cashFlowData.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No cash flow data for this period.
            </p>
          ) : (
            <div className="mt-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashFlowData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip
                    formatter={(value) =>
                      formatCents(Math.round(Number(value ?? 0) * 100))
                    }
                  />
                  <Legend />
                  <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="Expenses"
                    fill="#f43f5e"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {!cashFlowLoading && cashFlow.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Month</th>
                    <th className="px-3 py-2 text-right font-medium">Income</th>
                    <th className="px-3 py-2 text-right font-medium">
                      Expenses
                    </th>
                    <th className="px-3 py-2 text-right font-medium">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cashFlow.map((item) => (
                    <tr key={item.month}>
                      <td className="px-3 py-2 text-slate-700">{item.month}</td>
                      <td className="px-3 py-2 text-right font-medium text-slate-900">
                        {formatCents(item.incomeCents)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-slate-900">
                        {formatCents(item.expenseCents)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-medium ${
                          item.netCents >= 0
                            ? "text-emerald-700"
                            : "text-rose-700"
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
