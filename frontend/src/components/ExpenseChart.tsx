'use client';
import { useRef, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { Expense } from "@/lib/api";

const colors = new Map([
  ["Food", "#0088FE"], ["Transport", "#00A980"], ["Travel", "#FFBB28"],
  ["Rent", "#FF8042"], ["Shopping", "#8884d8"], ["Others", "#64748b"],
]);

function categoryColor(name: string) {
  const fixed = colors.get(name);
  if (fixed) return fixed;
  let hash = 0;
  for (const char of name) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return `hsl(${hash % 360} 65% 45%)`;
}
const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const presets = ["This Month", "3 Months", "6 Months", "This Year", "All / Reset"] as const;
type Range = { start: string; end: string };
const all: Range = { start: "", end: "" };

function summarize(expenses: Expense[], range: Range, today: string, order: string[]) {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    const day = expense.date?.slice(0, 10);
    if (!day || day < range.start || day > (range.end || today)) continue;
    totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
  }
  return order.filter(name => totals.has(name)).map(name => ({
    name, value: totals.get(name)!, color: categoryColor(name),
  }));
}

export default function ExpenseChart({ expenses, categoryOrder }: { expenses: Expense[]; categoryOrder: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [range, setRange] = useState(all);
  const [draft, setDraft] = useState(all);
  const today = new Date().toISOString().slice(0, 10);
  const valid = draft.start <= (draft.end || today) && draft.end <= today;
  const chart = summarize(expenses, range, today, categoryOrder);
  const report = summarize(expenses, draft, today, categoryOrder);
  const period = `${range.start || "All dates"} through ${range.end || today}`;

  function selectPreset(preset: typeof presets[number]) {
    if (preset === "All / Reset") {
      setDraft(all);
      return;
    }
    const first = new Date(today);
    first.setUTCDate(1);
    if (preset === "This Year") first.setUTCMonth(0);
    if (preset === "3 Months") first.setUTCMonth(first.getUTCMonth() - 2);
    if (preset === "6 Months") first.setUTCMonth(first.getUTCMonth() - 5);
    setDraft({ start: first.toISOString().slice(0, 10), end: today });
  }

  return (
    <section className="mb-6 w-full rounded-3xl border border-slate-200 bg-white p-5 pb-6 shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold uppercase">Spending distribution</h2>
          <p className="mt-1 text-sm text-slate-600">{period}</p>
        </div>
        <button className="rounded-lg border border-slate-300 px-3 py-1 font-semibold"
          onClick={() => { setDraft(range); dialog.current?.showModal(); }}>Report</button>
      </div>
      {chart.length ? (
        <div className="mt-3 grid grid-cols-[2fr_3fr] items-center gap-2">
          <ul className="min-w-0 space-y-2 text-sm">
            {chart.map(({ name, color }) => <li key={name} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: color }} />
              <span className="break-all">{name}</span>
            </li>)}
          </ul>
          <div className="h-52 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chart} innerRadius="55%" outerRadius="94%" paddingAngle={5} dataKey="value">
                {chart.map(({ name, color }) => <Cell key={name} fill={color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          </div>
        </div>
      ) : <p className="mt-5 text-slate-600">No expenses in this period.</p>}

      <dialog ref={dialog} aria-labelledby="report-title"
        className="m-auto w-[min(26rem,92vw)] rounded-2xl bg-white p-6 text-slate-950 shadow-xl backdrop:bg-slate-900/50">
        <h2 id="report-title" className="mb-4 text-xl font-bold">Spending report</h2>
        <div className="flex flex-wrap gap-2">
          {presets.map(preset => <button key={preset} onClick={() => selectPreset(preset)}
            className="rounded-lg border border-slate-300 px-2 py-1 text-sm">{preset}</button>)}
        </div>
        <div className="my-4 grid gap-2 text-sm sm:grid-cols-2">
          <label>Start date<input type="date" max={draft.end || today} value={draft.start}
            className="block w-full rounded-lg border border-slate-400 p-2"
            onChange={e => setDraft({ ...draft, start: e.target.value })} /></label>
          <label>End date<input type="date" min={draft.start} max={today} value={draft.end}
            className="block w-full rounded-lg border border-slate-400 p-2"
            onChange={e => setDraft({ ...draft, end: e.target.value })} /></label>
        </div>
        {valid ? (
          <div>
            <p className="mb-2 font-bold">Total spending: {euro.format(report.reduce((sum, row) => sum + row.value, 0))}</p>
            {report.length ? <ul>{report.map(({ name, value }) => (
              <li key={name} className="flex justify-between border-b border-slate-200 py-1"><span>{name}</span>{euro.format(value)}</li>
            ))}</ul> : <p>No expenses in this period.</p>}
          </div>
        ) : <p role="alert">Choose a start date on or before the end date and keep both dates within today or earlier.</p>}
        <div className="mt-5 flex justify-end gap-4">
          <button onClick={() => dialog.current?.close()}>Cancel</button>
          <button disabled={!valid} className="rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white disabled:opacity-50"
            onClick={() => { setRange(draft); dialog.current?.close(); }}>Apply to chart</button>
        </div>
      </dialog>
    </section>
  );
}
