// @ts-check

import { validateExpenseInput } from "../shared/importValidation.js";

const STORAGE_KEY = "budget-manager-state-v1";

export class BudgetManager {
  constructor(storage = window.localStorage) {
    this.storage = storage;
    this.state = {
      budgets: {},
      expenses: []
    };
    this.load();
  }

  normalizeCategory(category) {
    return category.trim().toLowerCase();
  }

  setBudget(category, amount) {
    const key = this.normalizeCategory(category);
    const numericAmount = Number(amount);
    if (!key || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new Error("Budget category and amount are required.");
    }
    this.state.budgets[key] = numericAmount;
    this.save();
  }

  addExpense(category, amount, date) {
    const validation = validateExpenseInput(category, amount, date, (value) => this.normalizeCategory(value));
    if (!validation.ok) {
      throw new Error(validation.error);
    }
    this.state.expenses.push({
      id: crypto.randomUUID(),
      category: validation.value.category,
      amount: validation.value.amount,
      date: validation.value.date
    });
    this.save();
  }

  updateExpense(id, updates) {
    const expense = this.state.expenses.find((item) => item.id === id);
    if (!expense) {
      throw new Error("Expense not found.");
    }

    const category = updates.category ?? expense.category;
    const amount = updates.amount ?? expense.amount;
    const date = updates.date ?? expense.date;

    const validation = validateExpenseInput(category, amount, date, (value) => this.normalizeCategory(value));
    if (!validation.ok) {
      throw new Error(validation.error);
    }

    expense.category = validation.value.category;
    expense.amount = validation.value.amount;
    expense.date = validation.value.date;
    this.save();
  }

  deleteExpense(id) {
    const beforeCount = this.state.expenses.length;
    this.state.expenses = this.state.expenses.filter((item) => item.id !== id);
    if (this.state.expenses.length === beforeCount) {
      throw new Error("Expense not found.");
    }
    this.save();
  }

  getExpensesByMonth(month) {
    return this.state.expenses
      .filter((item) => item.date.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  getSummaryByMonth(month) {
    const expenses = this.getExpensesByMonth(month);
    const spentByCategory = {};

    for (const item of expenses) {
      spentByCategory[item.category] = (spentByCategory[item.category] || 0) + item.amount;
    }

    const categories = new Set([...Object.keys(this.state.budgets), ...Object.keys(spentByCategory)]);
    const summary = [];
    for (const category of categories) {
      const budget = this.state.budgets[category] || 0;
      const spent = spentByCategory[category] || 0;
      summary.push({
        category,
        budget,
        spent,
        remaining: Number((budget - spent).toFixed(2))
      });
    }

    return summary.sort((a, b) => a.category.localeCompare(b.category));
  }

  getTotalExpensesByMonth(month) {
    return this.getExpensesByMonth(month).reduce((sum, item) => sum + item.amount, 0);
  }

  exportExpensesCsv(month) {
    const expenses = this.getExpensesByMonth(month);
    const lines = ["id,category,amount,date"];
    for (const item of expenses) {
      lines.push(
        `${item.id},${this.escapeCsv(item.category)},${item.amount.toFixed(2)},${this.escapeCsv(item.date)}`
      );
    }
    return lines.join("\n");
  }

  importExpensesCsvRows(rows, mode = "merge", idGenerator = () => crypto.randomUUID()) {
    const result = { imported: 0, skipped: 0, errors: [] };
    if (!Array.isArray(rows) || rows.length === 0) {
      return result;
    }

    const [header, ...dataRows] = rows;
    const idx = {
      category: header.indexOf("category"),
      amount: header.indexOf("amount"),
      date: header.indexOf("date")
    };

    if (idx.category < 0 || idx.amount < 0 || idx.date < 0) {
      throw new Error("CSV must include category, amount, and date columns.");
    }

    if (mode === "replace") {
      this.state.expenses = [];
    }

    dataRows.forEach((row, i) => {
      const line = i + 2;
      const validation = validateExpenseInput(
        row[idx.category],
        row[idx.amount],
        row[idx.date],
        (value) => this.normalizeCategory(value)
      );
      if (!validation.ok) {
        result.skipped += 1;
        result.errors.push(`Row ${line}: invalid category/amount/date.`);
        return;
      }

      this.state.expenses.push({
        id: idGenerator(),
        category: validation.value.category,
        amount: validation.value.amount,
        date: validation.value.date
      });
      result.imported += 1;
    });

    this.save();
    return result;
  }

  escapeCsv(value) {
    const asString = String(value);
    if (asString.includes(",") || asString.includes("\"") || asString.includes("\n")) {
      return `"${asString.replaceAll("\"", "\"\"")}"`;
    }
    return asString;
  }

  save() {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  load() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      this.state.budgets = parsed.budgets || {};
      this.state.expenses = parsed.expenses || [];
    } catch {
      this.state = { budgets: {}, expenses: [] };
    }
  }

  getStateSnapshot() {
    return {
      budgets: { ...this.state.budgets },
      expenses: this.state.expenses.map((item) => ({ ...item }))
    };
  }

  restoreState(snapshot) {
    const budgets = snapshot && typeof snapshot === "object" && snapshot.budgets ? snapshot.budgets : {};
    const expenses = snapshot && typeof snapshot === "object" && Array.isArray(snapshot.expenses) ? snapshot.expenses : [];
    this.state = {
      budgets: { ...budgets },
      expenses: expenses.map((item) => ({ ...item }))
    };
    this.runIntegrityCheck();
    this.save();
  }

  runIntegrityCheck() {
    const validBudgets = {};
    let removedBudgets = 0;
    for (const [rawCategory, rawAmount] of Object.entries(this.state.budgets || {})) {
      const category = this.normalizeCategory(String(rawCategory || ""));
      const amount = Number(rawAmount);
      if (!category || !Number.isFinite(amount) || amount <= 0) {
        removedBudgets += 1;
        continue;
      }
      validBudgets[category] = amount;
    }
    this.state.budgets = validBudgets;

    const validExpenses = [];
    let removedExpenses = 0;
    for (const expense of this.state.expenses || []) {
      const validation = validateExpenseInput(
        expense?.category,
        expense?.amount,
        expense?.date,
        (value) => this.normalizeCategory(value)
      );
      if (!validation.ok) {
        removedExpenses += 1;
        continue;
      }
      validExpenses.push({
        id: String(expense?.id || crypto.randomUUID()),
        category: validation.value.category,
        amount: validation.value.amount,
        date: validation.value.date
      });
    }
    this.state.expenses = validExpenses;

    if (removedBudgets > 0 || removedExpenses > 0) {
      this.save();
    }
    return { removedBudgets, removedExpenses };
  }
}
