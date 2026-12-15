import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Account } from "../types/account";
import type { BillFrequency, RecurringBill } from "../types/recurringBill";
import { getAccounts } from "../services/accounts";
import {
  createRecurringBill,
  deactivateRecurringBill,
  getRecurringBills,
  updateRecurringBill,
} from "../services/recurringBills";
import { dollarsToCents, formatCents, formatDate } from "../utils/format";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/20";

const frequencies: BillFrequency[] = [
  "WEEKLY",
  "MONTHLY",
  "QUARTERLY",
  "YEARLY",
];

const frequencyLabels: Record<BillFrequency, string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  YEARLY: "Yearly",
};

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
}

function toDateInput(value: string) {
  return value.slice(0, 10);
}

function daysUntilDue(value: string) {
  const dueDate = new Date(`${toDateInput(value)}T00:00:00.000Z`);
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

export function BillsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [bills, setBills] = useState<RecurringBill[]>([]);
  const [showActiveOnly, setShowActiveOnly] = useState(true);
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseAccountId, setExpenseAccountId] = useState("");
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [frequency, setFrequency] = useState<BillFrequency>("MONTHLY");
  const [nextDueDate, setNextDueDate] = useState(() => today());
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getAccounts()
      .then((data) => setAccounts(data))
      .catch((error: unknown) => setError(errorMessage(error)));
  }, []);

  async function loadBills() {
    setLoading(true);
    setError("");

    try {
      const data = await getRecurringBills(showActiveOnly);
      setBills(data);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBills();
  }, [showActiveOnly]);

  const expenseAccounts = accounts.filter(
    (account) => account.accountType === "EXPENSE"
  );

  const paymentAccounts = accounts.filter(
    (account) =>
      account.accountType === "ASSET" || account.accountType === "LIABILITY"
  );

  function resetForm() {
    setEditingId("");
    setName("");
    setAmount("");
    setExpenseAccountId("");
    setPaymentAccountId("");
    setFrequency("MONTHLY");
    setNextDueDate(today());
    setIsActive(true);
  }

  function startEditing(bill: RecurringBill) {
    setEditingId(bill.id);
    setName(bill.name);
    setAmount((bill.amountCents / 100).toFixed(2));
    setExpenseAccountId(bill.expenseAccount.id);
    setPaymentAccountId(bill.paymentAccount.id);
    setFrequency(bill.frequency);
    setNextDueDate(toDateInput(bill.nextDueDate));
    setIsActive(bill.isActive);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    const amountCents = dollarsToCents(amount);

    if (
      !trimmedName ||
      !expenseAccountId ||
      !paymentAccountId ||
      amountCents === null ||
      amountCents <= 0
    ) {
      setError("Fill in every field and use a positive amount.");
      return;
    }

    setError("");
    setSubmitting(true);

    const input = {
      name: trimmedName,
      expenseAccountId,
      paymentAccountId,
      amountCents,
      frequency,
      nextDueDate,
      isActive,
    };

    try {
      if (editingId) {
        await updateRecurringBill(editingId, input);
      } else {
        await createRecurringBill(input);
      }

      resetForm();
      await loadBills();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeactivate(bill: RecurringBill) {
    if (!bill.isActive) {
      return;
    }

    const confirmed = window.confirm(`Deactivate "${bill.name}"?`);

    if (!confirmed) {
      return;
    }

    setError("");
    setDeactivatingId(bill.id);

    try {
      await deactivateRecurringBill(bill.id);

      if (editingId === bill.id) {
        resetForm();
      }

      await loadBills();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setDeactivatingId("");
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            Recurring
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Recurring bills
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            Track regular bills, their next due date, and the accounts used to
            pay them.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowActiveOnly(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              showActiveOnly
                ? "bg-emerald-600 text-white dark:bg-emerald-500"
                : "border border-slate-300 text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500"
            }`}
          >
            Active only
          </button>

          <button
            type="button"
            onClick={() => setShowActiveOnly(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              !showActiveOnly
                ? "bg-emerald-600 text-white dark:bg-emerald-500"
                : "border border-slate-300 text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500"
            }`}
          >
            All bills
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            {editingId ? "Edit recurring bill" : "Add a recurring bill"}
          </h2>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Bill name
            <input
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Internet"
              required
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Amount
            <input
              className={inputClass}
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              required
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Frequency
            <select
              className={inputClass}
              value={frequency}
              onChange={(event) =>
                setFrequency(event.target.value as BillFrequency)
              }
            >
              {frequencies.map((item) => (
                <option key={item} value={item}>
                  {frequencyLabels[item]}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Expense category
            <select
              className={inputClass}
              value={expenseAccountId}
              onChange={(event) => setExpenseAccountId(event.target.value)}
              required
            >
              <option value="">Choose expense category</option>
              {expenseAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Payment account
            <select
              className={inputClass}
              value={paymentAccountId}
              onChange={(event) => setPaymentAccountId(event.target.value)}
              required
            >
              <option value="">Choose payment account</option>
              {paymentAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Next due date
            <input
              className={inputClass}
              type="date"
              value={nextDueDate}
              onChange={(event) => setNextDueDate(event.target.value)}
              required
            />
          </label>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 md:col-span-2 lg:col-span-3">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 dark:border-slate-600 dark:bg-slate-800"
            />
            Active bill
          </label>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-500 dark:hover:bg-emerald-400"
          >
            {submitting
              ? "Saving..."
              : editingId
                ? "Save changes"
                : "Add bill"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            {showActiveOnly ? "Active bills" : "All bills"}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {showActiveOnly ? "Showing active bills only" : "Showing active and inactive bills"}
          </p>
        </div>

        <span className="text-sm text-slate-500 dark:text-slate-400">
          {bills.length} total
        </span>
      </div>

      {loading ? (
        <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Loading bills...
        </p>
      ) : bills.length === 0 ? (
        <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No bills found. Add one above.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {bills.map((bill) => {
            const days = daysUntilDue(bill.nextDueDate);
            const isOverdue = days < 0;
            const dueSoon = days >= 0 && days <= 7;

            const statusClass = !bill.isActive
              ? "bg-slate-100 text-slate-600 ring-slate-500/10 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-400/20"
              : isOverdue
                ? "bg-rose-50 text-rose-700 ring-rose-600/10 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-400/20"
                : dueSoon
                  ? "bg-amber-50 text-amber-700 ring-amber-600/10 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-400/20"
                  : "bg-emerald-50 text-emerald-700 ring-emerald-600/10 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-400/20";

            const statusText = !bill.isActive ? "Inactive" : dueLabel(days);

            return (
              <article
                key={bill.id}
                className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {bill.name}
                    </h3>
                    <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
                      {formatCents(bill.amountCents)}
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {frequencyLabels[bill.frequency]}
                    </p>
                  </div>

                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusClass}`}
                  >
                    {statusText}
                  </span>
                </div>

                <dl className="mt-4 grid gap-2.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Expense</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                      {bill.expenseAccount.name}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Payment</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                      {bill.paymentAccount.name}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Next due</dt>
                    <dd className="text-right font-medium text-slate-900 tabular-nums dark:text-slate-100">
                      {formatDate(bill.nextDueDate)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEditing(bill)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeactivate(bill)}
                    disabled={!bill.isActive || deactivatingId === bill.id}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                  >
                    {deactivatingId === bill.id
                      ? "Deactivating..."
                      : bill.isActive
                        ? "Deactivate"
                        : "Inactive"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
