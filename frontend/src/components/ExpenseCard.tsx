import { useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteExpense, updateExpense, type Expense } from "@/lib/api";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const field = "block w-full rounded-lg border border-gray-400 px-2 py-1";

export default function ExpenseCard({ expense, onChange }: { expense: Expense; onChange: () => Promise<void> }) {
  const { id, title, amount, category, date } = expense;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const day = date?.slice(0, 10);

  async function mutate(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      setEditing(false);
      await onChange();
    } catch {
      setError("Could not update this expense. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selectedDay = String(data.get("date"));
    const editedAmount = Number(data.get("amount"));
    if (!Number.isFinite(editedAmount) || editedAmount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    void mutate(() => updateExpense(id, {
      title: String(data.get("title")).trim(),
      amount: editedAmount,
      category: String(data.get("category")).trim(),
      date: selectedDay + (date?.slice(10) || "T00:00:00"),
    }));
  }

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      {editing ? (
        <form onSubmit={save}>
          <fieldset disabled={busy} className="grid gap-2 text-sm">
            <dl>
              <dt>Original input</dt>
              <dd className="mt-1 w-fit max-w-full whitespace-pre-wrap break-words rounded bg-zinc-200 px-2 py-1 text-zinc-800">
                {expense.original_text?.trim() ? expense.original_text : "No data"}
              </dd>
            </dl>
            <label>Title<input name="title" className={field} defaultValue={title} pattern=".*\S.*" required /></label>
            <label>Amount (€)<input name="amount" className={field} type="number" step="any" defaultValue={amount} required /></label>
            <label>Category<input name="category" className={field} defaultValue={category} pattern=".*\S.*" required /></label>
            <label>Date<input name="date" className={field} type="date" defaultValue={day} required /></label>
            <div className="flex gap-4">
              <button className="font-semibold text-blue-700">Save</button>
              <button type="button" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 break-words">
            <p className="font-bold">{title}</p>
            <p className="text-sm text-gray-600">{category}</p>
            {day && Number.isFinite(Date.parse(day)) && (
              <time className="text-sm text-gray-600" dateTime={day}>{dateFormat.format(Date.parse(day))}</time>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-semibold text-red-700">{Number.isFinite(amount) ? `€${amount.toFixed(2)}` : "Invalid amount"}</p>
            <button aria-label={`Edit ${title}`} disabled={busy} className="p-2 text-blue-700"
              onClick={() => { setError(""); setEditing(true); }}><Pencil size={16} /></button>
            <button aria-label={`Delete ${title}`} disabled={busy} className="p-2 text-red-700"
              onClick={() => { if (window.confirm(`Delete “${title}”?`)) void mutate(() => deleteExpense(id)); }}><Trash2 size={16} /></button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </article>
  );
}
