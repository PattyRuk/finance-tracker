import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Account } from "../types/account";
import type { Transaction } from "../types/transaction";
import { getAccounts } from "../services/accounts";
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
} from "../services/transactions";
import { dollarsToCents, formatCents, formatDate } from "../utils/format";

type LineSide = "debit" | "credit";

type LineInput = {
  id: string;
  ledgerAccountId: string;
  side: LineSide;
  amount: string;
};

const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/20";

function newLine(side: LineSide): LineInput {
  return {
    id: crypto.randomUUID(),
    ledgerAccountId: "",
    side,
    amount: "",
  };
}

function initialLines() {
  return [newLine("debit"), newLine("credit")];
}

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function TransactionsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [date, setDate] = useState(() => today());
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [lines, setLines] = useState<LineInput[]>(() => initialLines());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getAccounts(), getTransactions()])
      .then(([accountData, transactionData]) => {
        setAccounts(accountData);
        setTransactions(transactionData);
      })
      .catch((error: unknown) => setError(errorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const debitTotal = lines.reduce((total, line) => {
    return line.side === "debit"
      ? total + (dollarsToCents(line.amount) ?? 0)
      : total;
  }, 0);

  const creditTotal = lines.reduce((total, line) => {
    return line.side === "credit"
      ? total + (dollarsToCents(line.amount) ?? 0)
      : total;
  }, 0);

  const difference = Math.abs(debitTotal - creditTotal);

  const everyLineIsComplete = lines.every((line) => {
    const cents = dollarsToCents(line.amount);

    return line.ledgerAccountId !== "" && cents !== null && cents > 0;
  });

  const isBalanced = debitTotal > 0 && debitTotal === creditTotal;
  const canSubmit = everyLineIsComplete && isBalanced;

  function accountName(accountId: string) {
    return (
      accounts.find((account) => account.id === accountId)?.name ??
      "Unknown account"
    );
  }

  function updateLine(index: number, changes: Partial<LineInput>) {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...changes } : line
      )
    );
  }

  function addLine() {
    setLines((current) => [...current, newLine("debit")]);
  }

  function removeLine(index: number) {
    setLines((current) =>
      current.filter((_, lineIndex) => lineIndex !== index)
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedDescription = description.trim();

    if (!trimmedDescription) {
      setError("Enter a description.");
      return;
    }

    if (!canSubmit) {
      setError(
        "Each line needs an account and a positive amount. Debits and credits must match."
      );
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const transaction = await createTransaction({
        entryDate: date,
        description: trimmedDescription,
        reference: reference.trim() || undefined,
        lines: lines.map((line) => {
          const cents = dollarsToCents(line.amount) ?? 0;

          return {
            ledgerAccountId: line.ledgerAccountId,
            debitCents: line.side === "debit" ? cents : 0,
            creditCents: line.side === "credit" ? cents : 0,
          };
        }),
      });

      setTransactions((current) => [transaction, ...current]);
      setDescription("");
      setReference("");
      setLines(initialLines());
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(transaction: Transaction) {
    const confirmed = window.confirm(`Delete "${transaction.description}"?`);

    if (!confirmed) {
      return;
    }

    setError("");
    setDeletingId(transaction.id);

    try {
      await deleteTransaction(transaction.id);

      setTransactions((current) =>
        current.filter((item) => item.id !== transaction.id)
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          Ledger
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Transactions
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Record balanced journal entries. Every debit must have a matching
          credit.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            Add a transaction
          </h2>

          <button
            type="button"
            onClick={addLine}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
          >
            Add line
          </button>
        </div>

        <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-3">
          <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Date
            <input
              className={inputClass}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>

          <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Description
            <input
              className={inputClass}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="e.g. Groceries"
              required
            />
          </label>

          <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Reference (optional)
            <input
              className={inputClass}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="e.g. INV-001"
            />
          </label>
        </div>

        <div className="mt-5 grid gap-3">
          {lines.map((line, index) => (
            <div
              key={line.id}
              className="grid min-w-0 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40 md:grid-cols-[1fr_140px_160px_auto] md:items-end"
            >
              <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                Account
                <select
                  className={inputClass}
                  value={line.ledgerAccountId}
                  onChange={(event) =>
                    updateLine(index, {
                      ledgerAccountId: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Choose account</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name} ({account.accountType})
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                Side
                <select
                  className={inputClass}
                  value={line.side}
                  onChange={(event) =>
                    updateLine(index, {
                      side: event.target.value as LineSide,
                    })
                  }
                >
                  <option value="debit">Debit</option>
                  <option value="credit">Credit</option>
                </select>
              </label>

              <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                Amount
                <input
                  className={inputClass}
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={line.amount}
                  onChange={(event) =>
                    updateLine(index, { amount: event.target.value })
                  }
                  placeholder="0.00"
                  required
                />
              </label>

              <button
                type="button"
                onClick={() => removeLine(index)}
                disabled={lines.length <= 2}
                className="rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm dark:bg-slate-800/40 md:grid-cols-3">
          <p className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-400">
            Debits
            <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {formatCents(debitTotal)}
            </span>
          </p>

          <p className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-400">
            Credits
            <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {formatCents(creditTotal)}
            </span>
          </p>

          <div className="flex items-center justify-between gap-4">
            {isBalanced ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/10 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-400/20">
                Balanced
              </span>
            ) : (
              <span className="text-sm text-rose-600 dark:text-rose-400">
                Difference
              </span>
            )}
            <span
              className={`font-semibold tabular-nums ${
                isBalanced
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatCents(difference)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting || !canSubmit}
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-500 dark:hover:bg-emerald-400"
          >
            {submitting ? "Adding..." : "Add transaction"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          Recent transactions
        </h2>
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {transactions.length} total
        </span>
      </div>

      {loading ? (
        <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Loading transactions...
        </p>
      ) : transactions.length === 0 ? (
        <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No transactions yet. Add one above.
        </p>
      ) : (
        <div className="mt-4 grid gap-4">
          {transactions.map((transaction) => {
            const total = transaction.lines.reduce(
              (sum, line) => sum + line.debitCents,
              0
            );

            return (
              <article
                key={transaction.id}
                className="rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {transaction.description}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDate(transaction.entryDate)}
                      {transaction.reference ? ` • ${transaction.reference}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCents(total)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleDelete(transaction)}
                      disabled={deletingId === transaction.id}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                    >
                      {deletingId === transaction.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>

                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transaction.lines.map((line) => (
                    <li
                      key={line.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"
                    >
                      <span className="text-slate-700 dark:text-slate-300">
                        {accountName(line.ledgerAccountId)}
                      </span>
                      <span
                        className={`font-medium tabular-nums ${
                          line.debitCents > 0
                            ? "text-slate-900 dark:text-slate-100"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {line.debitCents > 0
                          ? `Debit ${formatCents(line.debitCents)}`
                          : `Credit ${formatCents(line.creditCents)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
