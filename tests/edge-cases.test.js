// Extra edge cases added by the tester.
const test = require('node:test');
const assert = require('node:assert');
const Calculator = require('../calculator.js');

const { run, formatNumber, addToHistory } = Calculator;

test('long precedence chain: 2 + 3 × 4 - 10 ÷ 4 = 11.5', () => {
  assert.strictEqual(run(['2', '+', '3', '×', '4', '-', '1', '0', '÷', '4', '=']).display, '11.5');
});

test('percent after + uses the precedence value on the left: 2 + 3 × 4 + 10% = 15.4', () => {
  assert.strictEqual(run(['2', '+', '3', '×', '4', '+', '1', '0', '%', '=']).display, '15.4');
});

test('1 ÷ 3 is rounded to 12 significant digits', () => {
  assert.strictEqual(run(['1', '÷', '3', '=']).display, '0.333333333333');
});

test('0.1 × 3 shows 0.3', () => {
  assert.strictEqual(run(['0', '.', '1', '×', '3', '=']).display, '0.3');
});

test('scientific notation for large negative and tiny values', () => {
  assert.strictEqual(formatNumber(-1e15), '-1e+15');
  assert.strictEqual(formatNumber(1e-7), '1e-7');
  assert.strictEqual(formatNumber(123456789012345), '1.23456789012e+14');
  assert.strictEqual(formatNumber(999999999999), '999999999999');
});

test('divide by zero inside the left side of a percent shows the message without throwing', () => {
  assert.doesNotThrow(() => run(['1', '÷', '0', '+', '5', '%']));
  assert.strictEqual(run(['1', '÷', '0', '+', '5', '%']).display, Calculator.DIVIDE_BY_ZERO);
});

test('0 ÷ 5 = 0 is not a divide-by-zero error', () => {
  assert.strictEqual(run(['0', '÷', '5', '=']).display, '0');
});

test('after divide by zero, a decimal point starts fresh and operators/sign are ignored', () => {
  assert.strictEqual(run(['1', '÷', '0', '=', '.', '5']).display, '0.5');
  assert.strictEqual(run(['1', '÷', '0', '=', '±']).display, Calculator.DIVIDE_BY_ZERO);
  assert.strictEqual(run(['1', '÷', '0', '=', 'Backspace']).display, '0');
});

test('negative operand via sign toggle: -5 × 2 = -10', () => {
  assert.strictEqual(run(['5', '±', '×', '2', '=']).display, '-10');
});

test('equals with nothing or an incomplete expression does not throw or record history', () => {
  assert.strictEqual(run(['=']).entry, null);
  assert.strictEqual(run(['5', '+', '=']).display, '5');
  assert.strictEqual(run(['5', '+', '=']).entry, null);
});

test('leading zeros collapse to a single 0', () => {
  assert.strictEqual(run(['0', '0', '0']).display, '0');
  assert.strictEqual(run(['0', '0', '7']).display, '7');
});

test('history: 11 additions keep exactly the 10 newest, newest first', () => {
  let history = [];
  for (let i = 1; i <= 11; i++) history = addToHistory(history, { expression: `${i} + 0`, result: String(i) });
  assert.strictEqual(history.length, 10);
  assert.deepStrictEqual(history.map((e) => e.result), ['11', '10', '9', '8', '7', '6', '5', '4', '3', '2']);
});
