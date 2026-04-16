// @ts-check

export class CalculatorEngine {
  constructor() {
    this.history = [];
    this.memory = 0;
    this.clear();
  }

  clear() {
    this.current = "0";
    this.previous = null;
    this.operator = null;
    this.overwrite = false;
    this.error = "";
  }

  deleteLast() {
    if (this.overwrite || this.error) {
      this.current = "0";
      this.overwrite = false;
      this.error = "";
      return;
    }

    if (this.current.length <= 1 || (this.current.length === 2 && this.current.startsWith("-"))) {
      this.current = "0";
      return;
    }

    this.current = this.current.slice(0, -1);
  }

  inputDigit(digit) {
    if (this.error) {
      this.current = "0";
      this.error = "";
    }

    if (this.overwrite) {
      this.current = digit;
      this.overwrite = false;
      return;
    }

    if (this.current === "0") {
      this.current = digit;
      return;
    }

    this.current += digit;
  }

  inputDecimal() {
    if (this.error) {
      this.current = "0";
      this.error = "";
    }

    if (this.overwrite) {
      this.current = "0.";
      this.overwrite = false;
      return;
    }

    if (!this.current.includes(".")) {
      this.current += ".";
    }
  }

  chooseOperator(nextOperator) {
    if (this.error) {
      this.error = "";
    }

    const currentValue = Number(this.current);
    if (Number.isNaN(currentValue)) {
      this.error = "Invalid number";
      return;
    }

    if (this.previous === null) {
      this.previous = currentValue;
    } else if (!this.overwrite) {
      const result = this.compute(this.previous, currentValue, this.operator);
      if (result === null) {
        return;
      }
      this.previous = result;
      this.current = String(result);
    }

    this.operator = nextOperator;
    this.overwrite = true;
  }

  evaluate() {
    if (this.operator === null || this.previous === null) {
      return;
    }

    const currentValue = Number(this.current);
    if (Number.isNaN(currentValue)) {
      this.error = "Invalid number";
      return;
    }

    const expression = `${this.previous} ${this.operator} ${currentValue}`;
    const result = this.compute(this.previous, currentValue, this.operator);
    if (result === null) {
      return;
    }

    this.current = String(result);
    this.previous = null;
    this.operator = null;
    this.overwrite = true;
    this.pushHistory(expression, result);
  }

  compute(left, right, operator) {
    let result = 0;
    if (operator === "+") result = left + right;
    if (operator === "-") result = left - right;
    if (operator === "*") result = left * right;
    if (operator === "/") {
      if (right === 0) {
        this.error = "Cannot divide by zero";
        this.current = "0";
        this.previous = null;
        this.operator = null;
        this.overwrite = true;
        return null;
      }
      result = left / right;
    }

    return Number(result.toFixed(10)).valueOf();
  }

  pushHistory(expression, result) {
    this.history.unshift({ expression, result });
    this.history = this.history.slice(0, 10);
  }

  useHistoryValue(value) {
    this.current = String(value);
    this.previous = null;
    this.operator = null;
    this.overwrite = true;
    this.error = "";
  }

  getDisplay() {
    return this.current;
  }

  getStatus() {
    if (this.error) return this.error;
    if (this.previous !== null && this.operator) return `${this.previous} ${this.operator}`;
    return "";
  }

  getHistory() {
    return [...this.history];
  }

  memoryClear() {
    this.memory = 0;
  }

  memoryRecall() {
    this.useHistoryValue(this.memory);
  }

  memoryAdd() {
    this.memory += Number(this.current);
  }

  memorySubtract() {
    this.memory -= Number(this.current);
  }

  getMemory() {
    return this.memory;
  }
}
