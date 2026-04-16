import test from "node:test";
import assert from "node:assert/strict";
import { BudgetManager } from "../src/core/budgetManager.js";

function createMockStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, value);
    }
  };
}

test("stores budget and monthly expense summary", () => {
  const manager = new BudgetManager(createMockStorage());
  manager.setBudget("food", 400);
  manager.addExpense("food", 120.55, "2026-04-10");
  manager.addExpense("food", 100, "2026-04-11");

  const summary = manager.getSummaryByMonth("2026-04");
  assert.equal(summary.length, 1);
  assert.equal(summary[0].category, "food");
  assert.equal(summary[0].budget, 400);
  assert.equal(summary[0].spent, 220.55);
  assert.equal(summary[0].remaining, 179.45);
});

test("filters expenses by month", () => {
  const manager = new BudgetManager(createMockStorage());
  manager.addExpense("travel", 50, "2026-04-10");
  manager.addExpense("travel", 25, "2026-05-10");

  const april = manager.getExpensesByMonth("2026-04");
  const may = manager.getExpensesByMonth("2026-05");
  assert.equal(april.length, 1);
  assert.equal(may.length, 1);
});

test("updates and deletes an expense", () => {
  const manager = new BudgetManager(createMockStorage());
  manager.addExpense("travel", 50, "2026-04-10");
  const [expense] = manager.getExpensesByMonth("2026-04");

  manager.updateExpense(expense.id, { amount: 75, category: "transport" });
  const [updated] = manager.getExpensesByMonth("2026-04");
  assert.equal(updated.amount, 75);
  assert.equal(updated.category, "transport");

  manager.deleteExpense(expense.id);
  assert.equal(manager.getExpensesByMonth("2026-04").length, 0);
});

test("exports expenses to csv", () => {
  const manager = new BudgetManager(createMockStorage());
  manager.addExpense("food", 12.5, "2026-04-10");
  const csv = manager.exportExpensesCsv("2026-04");
  assert.match(csv, /id,category,amount,date/);
  assert.match(csv, /food,12.50,2026-04-10/);
});

test("imports expenses csv rows with validation", () => {
  const manager = new BudgetManager(createMockStorage());
  const rows = [
    ["category", "amount", "date"],
    ["food", "25.5", "2026-04-03"],
    ["", "10", "2026-04-04"],
    ["travel", "0", "2026-04-05"]
  ];

  const result = manager.importExpensesCsvRows(rows, "merge", () => "id-import");
  assert.equal(result.imported, 1);
  assert.equal(result.skipped, 2);
  assert.equal(manager.getExpensesByMonth("2026-04").length, 1);
});
