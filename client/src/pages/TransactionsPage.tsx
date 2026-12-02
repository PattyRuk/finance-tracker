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
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/20";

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
    const confirmed = window.confirm(
      `Delete "${transaction.description}"?`
    );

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
        <h1 className="text-2xl font-bold text-slate-900">Transactions</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Record balanced journal entries. Every debit must have a matching
          credit.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Add a transaction
          </h2>

          <button
            type="button"
            onClick={addLine}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
          >
            Add line
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Date
            <input
              className={inputClass}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Description
            <input
              className={inputClass}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="e.g. Groceries"
              required
            />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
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
              className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 md:grid-cols-[1fr_130px_150px_auto] md:items-end"
            >
              <label className="grid gap-1 text-sm font-medium text-slate-700">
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

              <label className="grid gap-1 text-sm font-medium text-slate-700">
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

              <label className="grid gap-1 text-sm font-medium text-slate-700">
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
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm md:grid-cols-3">
          <p className="flex items-center justify-between gap-4 text-slate-600">
            Debits
            <span className="font-semibold text-slate-900">
              {formatCents(debitTotal)}
            </span>
          </p>

          <p className="flex items-center justify-between gap-4 text-slate-600">
            Credits
            <span className="font-semibold text-slate-900">
              {formatCents(creditTotal)}
            </span>
          </p>

          <p
            className={`flex items-center justify-between gap-4 ${
              isBalanced ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {isBalanced ? "Balanced" : "Difference"}
            <span className="font-semibold">{formatCents(difference)}</span>
          </p>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting || !canSubmit}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Adding..." : "Add transaction"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Recent transactions
        </h2>
        <span className="text-sm text-slate-500">
          {transactions.length} total
        </span>
      </div>

      {loading ? (
        <p className="mt-4 rounded-xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm">
          Loading transactions...
        </p>
      ) : transactions.length === 0 ? (
        <p className="mt-4 rounded-xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-500 shadow-sm">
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
                className="rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {transaction.description}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatDate(transaction.entryDate)}
                      {transaction.reference
                        ? ` • ${transaction.reference}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCents(total)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleDelete(transaction)}
                      disabled={deletingId === transaction.id}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deletingId === transaction.id
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  </div>
                </div>

                <ul className="divide-y divide-slate-100">
                  {transaction.lines.map((line) => (
                    <li
                      key={line.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"
                    >
                      <span className="text-slate-700">
                        {accountName(line.ledgerAccountId)}
                      </span>
                      <span
                        className={
                          line.debitCents > 0
                            ? "font-semibold text-slate-900"
                            : "font-semibold text-slate-500"
                        }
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
