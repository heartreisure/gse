// @ts-check

export class CalculatorController {
  constructor(engine, elements) {
    this.engine = engine;
    this.elements = elements;
  }

  init() {
    this.elements.keys.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      this.runAction(button.dataset.action, button.dataset.value);
    });

    window.addEventListener("keydown", (event) => {
      if (/^[0-9]$/.test(event.key)) return this.runAction("digit", event.key);
      if (event.key === ".") return this.runAction("decimal");
      if (["+", "-", "*", "/"].includes(event.key)) return this.runAction("operator", event.key);
      if (event.key === "Enter" || event.key === "=") return this.runAction("equals");
      if (event.key === "Backspace") return this.runAction("delete");
      if (event.key === "Escape") return this.runAction("clear");
      return undefined;
    });

    this.elements.history.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-history-value]");
      if (!button) return;
      this.engine.useHistoryValue(Number(button.dataset.historyValue));
      this.render();
    });

    this.elements.themeToggle.addEventListener("click", () => {
      const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
      this.applyTheme(nextTheme);
    });

    this.loadTheme();
    this.render();
  }

  runAction(action, value = "") {
    if (action === "digit") this.engine.inputDigit(value);
    if (action === "decimal") this.engine.inputDecimal();
    if (action === "operator") this.engine.chooseOperator(value);
    if (action === "equals") this.engine.evaluate();
    if (action === "clear") this.engine.clear();
    if (action === "delete") this.engine.deleteLast();
    if (action === "memory-clear") this.engine.memoryClear();
    if (action === "memory-recall") this.engine.memoryRecall();
    if (action === "memory-add") this.engine.memoryAdd();
    if (action === "memory-subtract") this.engine.memorySubtract();
    this.render();
  }

  render() {
    this.elements.display.textContent = this.engine.getDisplay();
    const memoryText = this.engine.getMemory() !== 0 ? `M:${this.engine.getMemory()}` : "";
    const statusText = this.engine.getStatus();
    this.elements.status.textContent = [statusText, memoryText].filter(Boolean).join("  ");
    this.renderHistory();
  }

  renderHistory() {
    const items = this.engine.getHistory();
    this.elements.history.innerHTML = "";

    if (items.length === 0) {
      this.elements.history.innerHTML = "<li>No calculations yet.</li>";
      return;
    }

    for (const item of items) {
      const listItem = document.createElement("li");
      listItem.innerHTML = `
        <button class="history-item-btn" data-history-value="${item.result}">
          ${item.expression} = ${item.result}
        </button>
      `;
      this.elements.history.appendChild(listItem);
    }
  }

  loadTheme() {
    const saved = window.localStorage.getItem("calc-theme");
    const initialTheme = saved === "light" ? "light" : "dark";
    this.applyTheme(initialTheme, false);
  }

  applyTheme(theme, persist = true) {
    document.body.dataset.theme = theme;
    if (persist) {
      window.localStorage.setItem("calc-theme", theme);
    }
  }
}
