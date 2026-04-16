// @ts-check

import { parseTabularRowsFromFile } from "../infrastructure/importers/fileImporters.js";
import { APP_EVENTS } from "./events.js";

export class BudgetAppService {
  /**
   * @param {import("../core/budgetManager.js").BudgetManager} manager
   * @param {import("./store.js").AppStore} store
   */
  constructor(manager, store) {
    this.manager = manager;
    this.store = store;
  }

  saveBudget(category, amount) {
    this.manager.setBudget(category, amount);
    this.store.publish(APP_EVENTS.BUDGET_CHANGED);
  }

  addExpense(category, amount, date) {
    this.manager.addExpense(category, amount, date);
    this.store.publish(APP_EVENTS.BUDGET_CHANGED);
  }

  updateExpense(id, payload) {
    this.manager.updateExpense(id, payload);
    this.store.publish(APP_EVENTS.BUDGET_CHANGED);
  }

  deleteExpense(id) {
    this.manager.deleteExpense(id);
    this.store.publish(APP_EVENTS.BUDGET_CHANGED);
  }

  /**
   * @param {string} month
   * @returns {import("../shared/serviceTypes.js").BudgetMonthlyView}
   */
  getMonthlyView(month) {
    return {
      summary: this.manager.getSummaryByMonth(month),
      expenses: this.manager.getExpensesByMonth(month)
    };
  }

  exportMonthlyExpenses(month) {
    return this.manager.exportExpensesCsv(month);
  }

  /**
   * @param {File} file
   * @param {"merge"|"replace"} mode
   * @returns {Promise<import("../shared/serviceTypes.js").ImportResult>}
   */
  async importExpensesFromFile(file, mode) {
    const rows = await parseTabularRowsFromFile(file);
    const result = this.manager.importExpensesCsvRows(rows, mode || "merge");
    this.store.publish(APP_EVENTS.BUDGET_CHANGED);
    return result;
  }

  getBudgetTemplateCsv() {
    return ["category,amount,date", "food,45.50,2026-04-03", "travel,120.00,2026-04-10"].join("\n");
  }
}
