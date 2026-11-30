import axios from "axios";

export interface Expense {
  id: number;
  original_text: string | null;
  title: string;
  amount: number;
  category: string;
  date: string | null;
}

const api = axios.create({ baseURL: "http://127.0.0.1:8000" });

export const getExpenses = () => api.get<Expense[]>("/expenses/");
export const getSummary = () => api.get("/expenses/summary/");
export type ExpenseDraft = Omit<Expense, "id" | "amount" | "original_text"> & {
  amount: number | null;
  original_text: string;
};
export const addExpenseAI = (text: string) =>
  api.post<{ draft: ExpenseDraft } | { data: Expense }>("/expenses/ai/", null, { params: { text_input: text } });
export const confirmExpense = (expense: ExpenseDraft & { amount: number; date: string }) =>
  api.post("/expenses/ai/confirm", expense);
export const updateExpense = (id: number, changes: Omit<Expense, "id" | "date" | "original_text"> & { date: string }) =>
  api.put<Expense>(`/expenses/${id}`, changes);
export const deleteExpense = (id: number) => api.delete(`/expenses/${id}`);
