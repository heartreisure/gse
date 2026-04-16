import test from "node:test";
import assert from "node:assert/strict";
import { BusinessManager } from "../src/core/businessManager.js";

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

test("adds clients and income", () => {
  const manager = new BusinessManager(createMockStorage(), () => "id-1");
  const client = manager.addClient("Acme Inc", "finance@acme.test");
  manager.addIncome(client.id, "Website redesign", 1200, "2026-04-12");

  const income = manager.getIncomeByMonth("2026-04");
  assert.equal(manager.getClients().length, 1);
  assert.equal(income.length, 1);
  assert.equal(income[0].clientName, "Acme Inc");
  assert.equal(manager.getRevenueByMonth("2026-04"), 1200);
});

test("exports income csv", () => {
  let counter = 0;
  const manager = new BusinessManager(createMockStorage(), () => `id-${++counter}`);
  const client = manager.addClient("Northwind LLC", "ops@northwind.test");
  manager.addIncome(client.id, "Monthly retainer", 850, "2026-04-03");

  const csv = manager.exportIncomeCsv("2026-04");
  assert.match(csv, /id,client,description,amount,date/);
  assert.match(csv, /Northwind LLC/);
  assert.match(csv, /Monthly retainer/);
  assert.match(csv, /850.00/);
});

test("imports income csv rows with validation", () => {
  let counter = 0;
  const manager = new BusinessManager(createMockStorage(), () => `id-${++counter}`);
  const rows = [
    ["client", "description", "amount", "date"],
    ["Acme Inc", "Retainer", "1000", "2026-04-01"],
    ["", "Bad row", "100", "2026-04-02"]
  ];

  const result = manager.importIncomeCsvRows(rows, "merge", () => `id-${++counter}`);
  assert.equal(result.imported, 1);
  assert.equal(result.skipped, 1);
  assert.equal(manager.getClients().length, 1);
  assert.equal(manager.getIncomeByMonth("2026-04").length, 1);
});
