import test from "node:test";
import assert from "node:assert/strict";
import { CalculatorEngine } from "../src/core/calculatorEngine.js";

test("adds two numbers", () => {
  const calc = new CalculatorEngine();
  calc.inputDigit("1");
  calc.chooseOperator("+");
  calc.inputDigit("2");
  calc.evaluate();
  assert.equal(calc.getDisplay(), "3");
});

test("prevents divide by zero", () => {
  const calc = new CalculatorEngine();
  calc.inputDigit("9");
  calc.chooseOperator("/");
  calc.inputDigit("0");
  calc.evaluate();
  assert.equal(calc.getStatus(), "Cannot divide by zero");
  assert.equal(calc.getDisplay(), "0");
});

test("stores result in history", () => {
  const calc = new CalculatorEngine();
  calc.inputDigit("7");
  calc.chooseOperator("*");
  calc.inputDigit("6");
  calc.evaluate();
  const history = calc.getHistory();
  assert.equal(history.length, 1);
  assert.equal(history[0].expression, "7 * 6");
  assert.equal(history[0].result, 42);
});

test("supports memory add, subtract, recall and clear", () => {
  const calc = new CalculatorEngine();
  calc.inputDigit("5");
  calc.memoryAdd();
  calc.clear();
  calc.inputDigit("2");
  calc.memorySubtract();
  calc.memoryRecall();
  assert.equal(calc.getDisplay(), "3");
  calc.memoryClear();
  assert.equal(calc.getMemory(), 0);
});
