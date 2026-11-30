'use client';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { getExpenses, addExpenseAI, type Expense, type ExpenseDraft } from '@/lib/api';
import ExpenseDetailsDialog from '@/components/ExpenseDetailsDialog';
import ExpenseCard from '@/components/ExpenseCard';
import ExpenseChart from '@/components/ExpenseChart';

export default function Home() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categoryOrder, setCategoryOrder] = useState<string[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<ExpenseDraft | null>(null);
  const [error, setError] = useState("");
  const [sort, setSort] = useState("newest");
  const description = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const field = description.current;
    if (!field) return;
    function resize() {
      if (!field) return;
      field.style.height = "auto";
      field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
    }
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [inputText]);

  const sortedExpenses = [...expenses];
  if (sort === "oldest") {
    sortedExpenses.sort((a, b) => (a.date || "~").localeCompare(b.date || "~") || a.id - b.id);
  } else if (sort === "amount") {
    sortedExpenses.sort((a, b) => b.amount - a.amount);
  } else if (sort === "category") {
    sortedExpenses.sort((a, b) => a.category.localeCompare(b.category, "en"));
  }

  async function fetchData() {
    try {
      const rows = (await getExpenses()).data;
      const categories = [...rows].sort((a, b) => a.id - b.id).map(row => row.category);
      let previous: string[] = [];
      try {
        const stored = JSON.parse(localStorage.getItem("expense-category-order") || "[]");
        if (Array.isArray(stored)) previous = stored.filter(name => typeof name === "string");
      } catch { /* Storage may be unavailable. */ }
      const order = [...new Set([...previous, ...categories])];
      try {
        localStorage.setItem("expense-category-order", JSON.stringify(order));
      } catch { /* The chart also works without persistent storage. */ }
      setCategoryOrder(order);
      setExpenses(rows);
      setError("");
    } catch {
      setError("Could not load expenses. Please refresh the page.");
    }
  }

  useEffect(() => {
    void fetchData();
  }, []);

  async function handleAISubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || !inputText.trim()) return;
    setLoading(true);
    try {
      const { data } = await addExpenseAI(inputText);
      if ("draft" in data) {
        setError("");
        setDraft(data.draft);
        return;
      }
      setInputText("");
      await fetchData();
    } catch (err) {
      const detail = isAxiosError(err) && err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not add this expense. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-md mx-auto p-6 bg-gray-50 text-gray-950 min-h-screen">
      <h1 className="text-2xl font-bold mb-6">Expense Tracker</h1>
      <ExpenseChart expenses={expenses} categoryOrder={categoryOrder} />

      <form onSubmit={handleAISubmit} className="bg-blue-700 p-6 rounded-3xl text-white mb-8 shadow-lg">
        <label htmlFor="description" className="block font-semibold mb-4 text-center">Describe an expense</label>
        <textarea id="description" ref={description} rows={1} required readOnly={loading}
          className="block w-full resize-none overflow-hidden p-3 rounded-xl bg-white border-2 border-slate-500 text-gray-950 focus:ring-2 focus:ring-blue-300"
          placeholder="e.g. I spent €50 on groceries yesterday"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button disabled={loading || !inputText.trim()}
          className="w-full mt-3 bg-white text-blue-700 font-bold py-3 rounded-xl hover:bg-gray-100 disabled:opacity-70">
          {loading ? "Adding expense…" : "Add expense"}
        </button>
      </form>
      {draft && <ExpenseDetailsDialog draft={draft} onCancel={() => setDraft(null)} onSaved={() => {
        setDraft(null);
        setInputText("");
        void fetchData();
      }} />}

      {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
      <h2 className="text-lg font-bold mb-4">Recent expenses</h2>
      <label className="mb-3 flex items-center gap-2 text-sm">Sort by
        <select value={sort} onChange={e => setSort(e.target.value)}
          className="rounded-lg border border-slate-400 bg-white px-2 py-1">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="amount">Highest amount first</option>
          <option value="category">Category (A–Z)</option>
        </select>
      </label>
      <div className="space-y-2">
        {sortedExpenses.map(exp => <ExpenseCard key={exp.id} expense={exp} onChange={fetchData} />)}
      </div>
    </main>
  );
}
