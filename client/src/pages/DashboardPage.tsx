import { useEffect, useState } from "react";
import type { DashboardSummary } from "../types/dashboard";
import { getDashboardSummary } from "../services/dashboard";
import { formatCents, formatDate } from "../utils/format";

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/20";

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

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function DashboardPage() {
  const [from, setFrom] = useState(() => firstDayOfMonth());
  const [to, setTo] = useState(() => today());
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!from || !to) {
      setSummary(null);
      setError("Choose both a start and end date.");
      setLoading(false);
      return;
    }

    if (from > to) {
      setSummary(null);
      setError("The From date must be on or before the To date.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    getDashboardSummary(from, to)
      .then((data) => setSummary(data))
      .catch((error: unknown) => setError(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [from, to]);

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            A summary of income, expenses, and recent activity.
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

      {error && (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm">
          Loading summary...
        </p>
      ) : summary ? (
        <>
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
              <p className="text-sm font-medium text-slate-500">
                Net movement
              </p>
              <p
                className={`mt-2 text-2xl font-bold ${
                  summary.netCents >= 0 ? "text-slate-900" : "text-rose-700"
                }`}
              >
                {formatCents(summary.netCents)}
              </p>
            </article>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Recent transactions
              </h2>
            </div>

            {summary.recentTransactions.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500">
                No transactions in this period.
              </p>
            ) : (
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
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}
