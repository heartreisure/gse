// @ts-check

import { validateIncomeInput } from "../shared/importValidation.js";

const STORAGE_KEY = "business-manager-state-v1";

export class BusinessManager {
  constructor(storage = window.localStorage, idGenerator = () => crypto.randomUUID()) {
    this.storage = storage;
    this.idGenerator = idGenerator;
    this.state = {
      clients: [],
      income: []
    };
    this.load();
  }

  addClient(name, email = "") {
    const normalizedName = String(name).trim();
    const normalizedEmail = String(email).trim();
    if (!normalizedName) {
      throw new Error("Client name is required.");
    }

    const client = {
      id: this.idGenerator(),
      name: normalizedName,
      email: normalizedEmail
    };
    this.state.clients.push(client);
    this.save();
    return client;
  }

  getClients() {
    return [...this.state.clients].sort((a, b) => a.name.localeCompare(b.name));
  }

  addIncome(clientId, description, amount, date) {
    const inputValidation = validateIncomeInput(clientId, description, amount, date);
    if (!clientId || !inputValidation.ok) {
      throw new Error(inputValidation.error || "Client, description, amount, and date are required.");
    }

    const client = this.state.clients.find((item) => item.id === clientId);
    if (!client) {
      throw new Error("Selected client was not found.");
    }

    this.state.income.push({
      id: this.idGenerator(),
      clientId,
      clientName: client.name,
      description: inputValidation.value.description,
      amount: inputValidation.value.amount,
      date: inputValidation.value.date
    });
    this.save();
  }

  getIncomeByMonth(month) {
    return this.state.income
      .filter((item) => item.date.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  getRevenueByMonth(month) {
    return this.getIncomeByMonth(month).reduce((sum, item) => sum + item.amount, 0);
  }

  exportIncomeCsv(month) {
    const income = this.getIncomeByMonth(month);
    const lines = ["id,client,description,amount,date"];
    for (const item of income) {
      lines.push(
        [
          item.id,
          this.escapeCsv(item.clientName),
          this.escapeCsv(item.description),
          item.amount.toFixed(2),
          this.escapeCsv(item.date)
        ].join(",")
      );
    }
    return lines.join("\n");
  }

  importIncomeCsvRows(rows, mode = "merge", idGenerator = () => this.idGenerator()) {
    const result = { imported: 0, skipped: 0, errors: [] };
    if (!Array.isArray(rows) || rows.length === 0) {
      return result;
    }

    const [header, ...dataRows] = rows;
    const idx = {
      client: header.indexOf("client"),
      description: header.indexOf("description"),
      amount: header.indexOf("amount"),
      date: header.indexOf("date")
    };

    if (idx.client < 0 || idx.description < 0 || idx.amount < 0 || idx.date < 0) {
      throw new Error("CSV must include client, description, amount, and date columns.");
    }

    if (mode === "replace") {
      this.state.income = [];
    }

    dataRows.forEach((row, i) => {
      const line = i + 2;
      const validation = validateIncomeInput(row[idx.client], row[idx.description], row[idx.amount], row[idx.date]);
      if (!validation.ok) {
        result.skipped += 1;
        result.errors.push(`Row ${line}: invalid client/description/amount/date.`);
        return;
      }

      const clientName = validation.value.client;
      let client = this.state.clients.find((item) => item.name.toLowerCase() === clientName.toLowerCase());
      if (!client) {
        client = { id: idGenerator(), name: clientName, email: "" };
        this.state.clients.push(client);
      }

      this.state.income.push({
        id: idGenerator(),
        clientId: client.id,
        clientName: client.name,
        description: validation.value.description,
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
      this.state.clients = Array.isArray(parsed.clients) ? parsed.clients : [];
      this.state.income = Array.isArray(parsed.income) ? parsed.income : [];
    } catch {
      this.state = { clients: [], income: [] };
    }
  }

  getStateSnapshot() {
    return {
      clients: this.state.clients.map((item) => ({ ...item })),
      income: this.state.income.map((item) => ({ ...item }))
    };
  }

  restoreState(snapshot) {
    const clients = snapshot && typeof snapshot === "object" && Array.isArray(snapshot.clients) ? snapshot.clients : [];
    const income = snapshot && typeof snapshot === "object" && Array.isArray(snapshot.income) ? snapshot.income : [];
    this.state = {
      clients: clients.map((item) => ({ ...item })),
      income: income.map((item) => ({ ...item }))
    };
    this.runIntegrityCheck();
    this.save();
  }

  runIntegrityCheck() {
    const validClients = [];
    const clientMap = new Map();
    let removedClients = 0;
    for (const client of this.state.clients || []) {
      const id = String(client?.id || this.idGenerator());
      const name = String(client?.name || "").trim();
      const email = String(client?.email || "").trim();
      if (!name) {
        removedClients += 1;
        continue;
      }
      const normalizedKey = name.toLowerCase();
      if (clientMap.has(normalizedKey)) {
        continue;
      }
      const record = { id, name, email };
      clientMap.set(normalizedKey, record);
      validClients.push(record);
    }
    this.state.clients = validClients;

    const validIncome = [];
    let removedIncome = 0;
    for (const income of this.state.income || []) {
      const validation = validateIncomeInput(
        income?.clientName || income?.clientId,
        income?.description,
        income?.amount,
        income?.date
      );
      if (!validation.ok) {
        removedIncome += 1;
        continue;
      }

      const normalizedClientName = validation.value.client;
      let client = this.state.clients.find((item) => item.name.toLowerCase() === normalizedClientName.toLowerCase());
      if (!client) {
        client = { id: this.idGenerator(), name: normalizedClientName, email: "" };
        this.state.clients.push(client);
      }

      validIncome.push({
        id: String(income?.id || this.idGenerator()),
        clientId: client.id,
        clientName: client.name,
        description: validation.value.description,
        amount: validation.value.amount,
        date: validation.value.date
      });
    }
    this.state.income = validIncome;

    if (removedClients > 0 || removedIncome > 0) {
      this.save();
    }
    return { removedClients, removedIncome };
  }
}
