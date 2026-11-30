import { useEffect, useRef, useState, type FormEvent } from "react";
import { confirmExpense, type ExpenseDraft } from "@/lib/api";

function today() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export default function ExpenseDetailsDialog({ draft, onCancel, onSaved }: {
  draft: ExpenseDraft;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const price = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(today);
  const [invalidPrice, setInvalidPrice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const amount = draft.amount ?? price.current?.valueAsNumber;
    if (amount === undefined || !Number.isFinite(amount) || amount <= 0) {
      setInvalidPrice(true);
      price.current?.focus();
      return;
    }
    setSaving(true);
    try {
      await confirmExpense({ ...draft, amount, date: draft.date ?? (date || today()) + "T00:00:00" });
    } catch {
      setError("Could not save this expense. Please try again.");
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <dialog ref={dialog} aria-labelledby="details-title"
      onCancel={e => { e.preventDefault(); if (!saving) onCancel(); }}
      className="m-auto w-[min(24rem,92vw)] rounded-2xl bg-white p-6 text-slate-950 shadow-xl backdrop:bg-slate-900/50">
      <form onSubmit={save} noValidate>
        <fieldset disabled={saving} className="grid gap-4">
          <legend id="details-title" className="mb-4 text-lg font-bold">Complete expense details</legend>
          {draft.amount === null && <label>Price (€)
            <input ref={price} type="number" step="any" required aria-invalid={invalidPrice}
              aria-describedby={invalidPrice ? "price-error" : undefined} onChange={() => setInvalidPrice(false)}
              className={`block w-full rounded-lg border p-2 ${invalidPrice ? "border-red-600 bg-red-50 outline-red-600" : "border-slate-400"}`} />
            {invalidPrice && <span id="price-error" className="text-sm text-red-700">Enter a price above zero.</span>}
          </label>}
          {!draft.date && <label>Date
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              className="block w-full rounded-lg border border-slate-400 p-2" />
          </label>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-4">
            <button type="button" onClick={onCancel}>Cancel</button>
            <button className="rounded-lg bg-blue-700 px-4 py-2 text-white">{saving ? "Saving…" : "Save"}</button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
