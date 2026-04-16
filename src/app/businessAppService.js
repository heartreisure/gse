// @ts-check

import { parseBusinessRowsFromDocx, parseTabularRowsFromFile } from "../infrastructure/importers/fileImporters.js";
import { APP_EVENTS } from "./events.js";

export class BusinessAppService {
  /**
   * @param {import("../core/businessManager.js").BusinessManager} manager
   * @param {import("../core/budgetManager.js").BudgetManager} budgetManager
   * @param {import("./store.js").AppStore} store
   */
  constructor(manager, budgetManager, store) {
    this.manager = manager;
    this.budgetManager = budgetManager;
    this.store = store;
  }

  addClient(name, email) {
    this.manager.addClient(name, email);
    this.store.publish(APP_EVENTS.BUSINESS_CHANGED);
  }

  addIncome(clientId, description, amount, date) {
    this.manager.addIncome(clientId, description, amount, date);
    this.store.publish(APP_EVENTS.BUSINESS_CHANGED);
  }

  /**
   * @returns {import("../shared/serviceTypes.js").ClientRecord[]}
   */
  getClients() {
    return this.manager.getClients();
  }

  /**
   * @param {string} month
   * @returns {import("../shared/serviceTypes.js").BusinessMonthlyView}
   */
  getMonthlyView(month) {
    const income = this.manager.getIncomeByMonth(month);
    const revenue = this.manager.getRevenueByMonth(month);
    const expenses = this.budgetManager.getTotalExpensesByMonth(month);
    return {
      income,
      revenue,
      expenses,
      profit: revenue - expenses,
      clientCount: this.manager.getClients().length
    };
  }

  exportMonthlyIncome(month) {
    return this.manager.exportIncomeCsv(month);
  }

  /**
   * @param {File} file
   * @param {"merge"|"replace"} mode
   * @returns {Promise<import("../shared/serviceTypes.js").ImportResult>}
   */
  async importIncomeFromFile(file, mode) {
    const fileName = file.name.toLowerCase();
    const rows = fileName.endsWith(".docx")
      ? await parseBusinessRowsFromDocx(file)
      : await parseTabularRowsFromFile(file);
    const result = this.manager.importIncomeCsvRows(rows, mode || "merge");
    this.store.publish(APP_EVENTS.BUSINESS_CHANGED);
    return result;
  }

  getBusinessTemplateCsv() {
    return [
      "client,description,amount,date",
      "Acme Inc,Website redesign milestone,1500.00,2026-04-05",
      "Northwind LLC,Monthly retainer,900.00,2026-04-08"
    ].join("\n");
  }
}
