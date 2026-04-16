// @ts-check

import { APP_EVENTS } from "../app/events.js";

export class BusinessManagerController {
  constructor(appService, store, elements) {
    this.appService = appService;
    this.store = store;
    this.elements = elements;
  }

  init() {
    this.elements.businessMonthInput.value = new Date().toISOString().slice(0, 7);
    this.elements.incomeDate.value = new Date().toISOString().slice(0, 10);

    this.elements.clientForm.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        this.appService.addClient(this.elements.clientName.value, this.elements.clientEmail.value);
        this.elements.clientForm.reset();
        this.setStatus("Client added.");
        this.render();
      } catch (error) {
        this.setStatus(error.message, true);
      }
    });

    this.elements.incomeForm.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        this.appService.addIncome(
          this.elements.incomeClient.value,
          this.elements.incomeDescription.value,
          this.elements.incomeAmount.value,
          this.elements.incomeDate.value
        );
        this.elements.incomeForm.reset();
        this.elements.incomeDate.value = new Date().toISOString().slice(0, 10);
        this.setStatus("Income record added.");
        this.render();
      } catch (error) {
        this.setStatus(error.message, true);
      }
    });

    this.elements.refreshBusinessView.addEventListener("click", () => this.render());
    this.elements.exportBusinessCsv.addEventListener("click", () => this.exportCsv());
    this.elements.importBusinessCsv.addEventListener("click", () => this.importCsv());
    this.elements.downloadBusinessTemplate.addEventListener("click", () => this.downloadTemplate());
    this.store.subscribe(APP_EVENTS.BUSINESS_CHANGED, () => this.render());
    this.store.subscribe(APP_EVENTS.BUDGET_CHANGED, () => this.render());
    this.render();
  }

  setStatus(message, isError = false) {
    this.elements.businessStatus.textContent = message;
    this.elements.businessStatus.style.color = isError ? "#fca5a5" : "";
    this.store.publish(APP_EVENTS.UI_STATUS, { message, isError });
  }

  renderClientOptions() {
    const clients = this.appService.getClients();
    this.elements.incomeClient.innerHTML = "";

    if (clients.length === 0) {
      this.elements.incomeClient.innerHTML = "<option value=''>Add a client first</option>";
      return;
    }

    for (const client of clients) {
      const option = document.createElement("option");
      option.value = client.id;
      option.textContent = client.email ? `${client.name} (${client.email})` : client.name;
      this.elements.incomeClient.appendChild(option);
    }
  }

  render() {
    this.renderClientOptions();
    const month = this.elements.businessMonthInput.value;
    const { income, revenue, expenses, profit, clientCount } = this.appService.getMonthlyView(month);

    this.elements.businessSummaryList.innerHTML = "";
    this.elements.businessSummaryList.innerHTML = `
      <li>Revenue: $${revenue.toFixed(2)}</li>
      <li>Expenses: $${expenses.toFixed(2)}</li>
      <li>Profit: $${profit.toFixed(2)}</li>
      <li>Clients: ${clientCount}</li>
    `;

    this.elements.incomeList.innerHTML = "";
    if (income.length === 0) {
      this.elements.incomeList.innerHTML = "<li>No income records for this month.</li>";
      return;
    }

    for (const item of income) {
      const li = document.createElement("li");
      li.textContent = `${item.date} - ${item.clientName}: ${item.description} ($${item.amount.toFixed(2)})`;
      this.elements.incomeList.appendChild(li);
    }
  }

  exportCsv() {
    const month = this.elements.businessMonthInput.value;
    const csv = this.appService.exportMonthlyIncome(month);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `income-${month || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.setStatus("Business CSV exported.");
  }

  async importCsv() {
    try {
      const file = this.elements.businessImportFile.files?.[0];
      if (!file) {
        this.setStatus("Choose a CSV file first.", true);
        return;
      }

      const mode = this.elements.businessImportMode.value || "merge";
      if (mode === "replace") {
        const confirmed = window.confirm("Replace mode will remove existing income records before import. Continue?");
        if (!confirmed) return;
      }
      const result = await this.appService.importIncomeFromFile(file, mode);
      const summary = `Imported ${result.imported}, skipped ${result.skipped}.`;
      const firstError = result.errors[0] ? ` ${result.errors[0]}` : "";
      this.setStatus(summary + firstError, result.skipped > 0);
      this.elements.businessImportFile.value = "";
      this.render();
    } catch (error) {
      this.setStatus(error.message, true);
    }
  }

  downloadTemplate() {
    const sample = this.appService.getBusinessTemplateCsv();
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "business-import-template.csv";
    link.click();
    URL.revokeObjectURL(url);
    this.setStatus("Business sample CSV downloaded. For Word use: Client:, Description:, Amount:, Date:, then ---");
  }
}
