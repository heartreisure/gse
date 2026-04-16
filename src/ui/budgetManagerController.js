// @ts-check

import { APP_EVENTS } from "../app/events.js";

export class BudgetManagerController {
  constructor(appService, store, calculatorEngine, elements) {
    this.appService = appService;
    this.store = store;
    this.calculatorEngine = calculatorEngine;
    this.elements = elements;
  }

  init() {
    this.elements.monthInput.value = new Date().toISOString().slice(0, 7);
    this.elements.expenseDate.value = new Date().toISOString().slice(0, 10);

    this.elements.budgetForm.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        this.appService.saveBudget(this.elements.budgetCategory.value, this.elements.budgetAmount.value);
        this.elements.budgetForm.reset();
        this.setStatus("Budget saved.");
        this.render();
      } catch (error) {
        this.setStatus(error.message, true);
      }
    });

    this.elements.expenseForm.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        this.appService.addExpense(
          this.elements.expenseCategory.value,
          this.elements.expenseAmount.value,
          this.elements.expenseDate.value
        );
        this.elements.expenseForm.reset();
        this.elements.expenseDate.value = new Date().toISOString().slice(0, 10);
        this.setStatus("Expense added.");
        this.render();
      } catch (error) {
        this.setStatus(error.message, true);
      }
    });

    this.elements.copyCalcValue.addEventListener("click", () => {
      const amount = Number(this.calculatorEngine.getDisplay());
      if (!Number.isFinite(amount) || amount <= 0) {
        this.setStatus("Calculator display must be a positive number.", true);
        return;
      }
      this.elements.expenseAmount.value = amount.toFixed(2);
      this.setStatus("Copied calculator value.");
    });

    this.elements.refreshButton.addEventListener("click", () => this.render());
    this.elements.exportBudgetCsv.addEventListener("click", () => this.exportCsv());
    this.elements.importBudgetCsv.addEventListener("click", () => this.importCsv());
    this.elements.downloadBudgetTemplate.addEventListener("click", () => this.downloadTemplate());
    this.elements.expenseList.addEventListener("click", (event) => this.handleExpenseActions(event));
    this.store.subscribe(APP_EVENTS.BUDGET_CHANGED, () => this.render());
    this.render();
  }

  setStatus(message, isError = false) {
    this.elements.status.textContent = message;
    this.elements.status.style.color = isError ? "#fca5a5" : "";
    this.store.publish(APP_EVENTS.UI_STATUS, { message, isError });
  }

  render() {
    const month = this.elements.monthInput.value;
    const { summary, expenses } = this.appService.getMonthlyView(month);

    this.elements.summaryList.innerHTML = "";
    if (summary.length === 0) {
      this.elements.summaryList.innerHTML = "<li>No budget data for this month.</li>";
    } else {
      for (const item of summary) {
        const li = document.createElement("li");
        li.textContent =
          `${item.category}: budget $${item.budget.toFixed(2)}, spent $${item.spent.toFixed(2)}, ` +
          `remaining $${item.remaining.toFixed(2)}`;
        this.elements.summaryList.appendChild(li);
      }
    }

    this.elements.expenseList.innerHTML = "";
    if (expenses.length === 0) {
      this.elements.expenseList.innerHTML = "<li>No expenses for this month.</li>";
    } else {
      for (const item of expenses) {
        const li = document.createElement("li");
        li.className = "expense-item";
        li.innerHTML = `
          <span>${item.date} - ${item.category}: $${item.amount.toFixed(2)}</span>
          <span class="expense-actions">
            <button type="button" data-action="edit" data-id="${item.id}">Edit</button>
            <button type="button" data-action="delete" data-id="${item.id}">Delete</button>
          </span>
        `;
        this.elements.expenseList.appendChild(li);
      }
    }
  }

  handleExpenseActions(event) {
    const button = event.target.closest("button[data-action][data-id]");
    if (!button) return;
    const { action, id } = button.dataset;

    try {
      if (action === "delete") {
        const confirmed = window.confirm("Delete this expense permanently?");
        if (!confirmed) return;
        this.appService.deleteExpense(id);
        this.setStatus("Expense deleted.");
        this.render();
        return;
      }

      if (action === "edit") {
        const category = window.prompt("Category:");
        if (!category) return;
        const amount = window.prompt("Amount:");
        if (!amount) return;
        const date = window.prompt("Date (YYYY-MM-DD):");
        if (!date) return;
        this.appService.updateExpense(id, { category, amount, date });
        this.setStatus("Expense updated.");
        this.render();
      }
    } catch (error) {
      this.setStatus(error.message, true);
    }
  }

  exportCsv() {
    const month = this.elements.monthInput.value;
    const csv = this.appService.exportMonthlyExpenses(month);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${month || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.setStatus("Budget CSV exported.");
  }

  async importCsv() {
    try {
      const file = this.elements.budgetImportFile.files?.[0];
      if (!file) {
        this.setStatus("Choose a CSV file first.", true);
        return;
      }

      const mode = this.elements.budgetImportMode.value || "merge";
      if (mode === "replace") {
        const confirmed = window.confirm("Replace mode will remove existing expenses before import. Continue?");
        if (!confirmed) return;
      }
      const result = await this.appService.importExpensesFromFile(file, mode);
      const summary = `Imported ${result.imported}, skipped ${result.skipped}.`;
      const firstError = result.errors[0] ? ` ${result.errors[0]}` : "";
      this.setStatus(summary + firstError, result.skipped > 0);
      this.elements.budgetImportFile.value = "";
      this.render();
    } catch (error) {
      this.setStatus(error.message, true);
    }
  }

  downloadTemplate() {
    const sample = this.appService.getBudgetTemplateCsv();
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "budget-import-template.csv";
    link.click();
    URL.revokeObjectURL(url);
    this.setStatus("Budget sample CSV downloaded.");
  }

}
