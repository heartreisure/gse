// @ts-check

import { CalculatorEngine } from "./core/calculatorEngine.js";
import { CalculatorController } from "./ui/calculatorController.js";
import { BudgetManager } from "./core/budgetManager.js";
import { BudgetManagerController } from "./ui/budgetManagerController.js";
import { BusinessManager } from "./core/businessManager.js";
import { BusinessManagerController } from "./ui/businessManagerController.js";
import { BudgetAppService } from "./app/budgetAppService.js";
import { BusinessAppService } from "./app/businessAppService.js";
import { AppStore } from "./app/store.js";
import { APP_EVENTS } from "./app/events.js";

const engine = new CalculatorEngine();
const store = new AppStore();

const controller = new CalculatorController(engine, {
  display: document.getElementById("display"),
  status: document.getElementById("status"),
  keys: document.querySelector(".keys"),
  history: document.getElementById("history"),
  themeToggle: document.getElementById("theme-toggle")
});

controller.init();

const budgetManager = new BudgetManager();
const budgetAppService = new BudgetAppService(budgetManager, store);
const budgetController = new BudgetManagerController(budgetAppService, store, engine, {
  budgetForm: document.getElementById("budget-form"),
  budgetCategory: document.getElementById("budget-category"),
  budgetAmount: document.getElementById("budget-amount"),
  expenseForm: document.getElementById("expense-form"),
  expenseCategory: document.getElementById("expense-category"),
  expenseAmount: document.getElementById("expense-amount"),
  expenseDate: document.getElementById("expense-date"),
  copyCalcValue: document.getElementById("copy-calc-value"),
  monthInput: document.getElementById("month-input"),
  budgetImportMode: document.getElementById("budget-import-mode"),
  budgetImportFile: document.getElementById("budget-import-file"),
  importBudgetCsv: document.getElementById("import-budget-csv"),
  downloadBudgetTemplate: document.getElementById("download-budget-template"),
  refreshButton: document.getElementById("refresh-budget-view"),
  exportBudgetCsv: document.getElementById("export-budget-csv"),
  status: document.getElementById("budget-status"),
  summaryList: document.getElementById("summary-list"),
  expenseList: document.getElementById("expense-list")
});

budgetController.init();

const businessManager = new BusinessManager();
const businessAppService = new BusinessAppService(businessManager, budgetManager, store);
const businessController = new BusinessManagerController(businessAppService, store, {
  clientForm: document.getElementById("client-form"),
  clientName: document.getElementById("client-name"),
  clientEmail: document.getElementById("client-email"),
  incomeForm: document.getElementById("income-form"),
  incomeClient: document.getElementById("income-client"),
  incomeDescription: document.getElementById("income-description"),
  incomeAmount: document.getElementById("income-amount"),
  incomeDate: document.getElementById("income-date"),
  businessMonthInput: document.getElementById("business-month-input"),
  businessImportMode: document.getElementById("business-import-mode"),
  businessImportFile: document.getElementById("business-import-file"),
  importBusinessCsv: document.getElementById("import-business-csv"),
  downloadBusinessTemplate: document.getElementById("download-business-template"),
  refreshBusinessView: document.getElementById("refresh-business-view"),
  exportBusinessCsv: document.getElementById("export-business-csv"),
  businessStatus: document.getElementById("business-status"),
  businessSummaryList: document.getElementById("business-summary-list"),
  incomeList: document.getElementById("income-list")
});

businessController.init();

const closeCardButtons = document.querySelectorAll(".close-card-btn");
const workspaceCards = document.querySelectorAll(".workspace-card");
const toast = document.getElementById("global-status-toast");
const backupJsonBtn = document.getElementById("backup-json-btn");
const restoreJsonBtn = document.getElementById("restore-json-btn");
const restoreJsonFile = document.getElementById("restore-json-file");
let toastTimerId;

function setLauncherMode() {
  document.body.dataset.viewMode = "launcher";
  for (const card of workspaceCards) {
    card.classList.remove("card-active");
  }
}

function openCard(cardId) {
  if (cardId === "landing") {
    setLauncherMode();
    return;
  }
  const card = document.getElementById(cardId);
  if (!card) return;
  document.body.dataset.viewMode = "card";
  for (const item of workspaceCards) {
    item.classList.remove("card-active");
  }
  card.classList.add("card-active");
}

document.addEventListener("click", (event) => {
  const openButton = event.target.closest("[data-open-card]");
  if (!openButton) return;
  openCard(openButton.dataset.openCard);
});

for (const button of closeCardButtons) {
  button.addEventListener("click", () => setLauncherMode());
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.dataset.viewMode === "card") {
    setLauncherMode();
  }
});

setLauncherMode();

const budgetIntegrity = budgetManager.runIntegrityCheck();
const businessIntegrity = businessManager.runIntegrityCheck();
if (
  budgetIntegrity.removedBudgets > 0 ||
  budgetIntegrity.removedExpenses > 0 ||
  businessIntegrity.removedClients > 0 ||
  businessIntegrity.removedIncome > 0
) {
  store.publish(APP_EVENTS.UI_STATUS, {
    message:
      "Startup integrity check removed invalid records. " +
      `Budgets:${budgetIntegrity.removedBudgets}, Expenses:${budgetIntegrity.removedExpenses}, ` +
      `Clients:${businessIntegrity.removedClients}, Income:${businessIntegrity.removedIncome}`,
    isError: true
  });
}

store.subscribe(APP_EVENTS.UI_STATUS, (payload) => {
  if (!toast || !payload?.message) return;
  toast.textContent = String(payload.message);
  toast.classList.toggle("error", Boolean(payload.isError));
  toast.classList.add("show");
  clearTimeout(toastTimerId);
  toastTimerId = setTimeout(() => toast.classList.remove("show"), 2400);
});

store.subscribe(APP_EVENTS.DATA_RESTORED, () => {
  store.publish(APP_EVENTS.BUDGET_CHANGED);
  store.publish(APP_EVENTS.BUSINESS_CHANGED);
});

backupJsonBtn?.addEventListener("click", () => {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      budget: budgetManager.getStateSnapshot(),
      business: businessManager.getStateSnapshot()
    }
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `finance-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  store.publish(APP_EVENTS.UI_STATUS, { message: "Backup downloaded.", isError: false });
});

restoreJsonBtn?.addEventListener("click", () => restoreJsonFile?.click());

restoreJsonFile?.addEventListener("change", async () => {
  const file = restoreJsonFile.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !parsed.data) {
      throw new Error("Invalid backup format.");
    }

    budgetManager.restoreState(parsed.data.budget || {});
    businessManager.restoreState(parsed.data.business || {});
    store.publish(APP_EVENTS.DATA_RESTORED);
    store.publish(APP_EVENTS.UI_STATUS, { message: "Backup restored successfully.", isError: false });
  } catch (error) {
    store.publish(APP_EVENTS.UI_STATUS, { message: error.message || "Restore failed.", isError: true });
  } finally {
    restoreJsonFile.value = "";
  }
});
