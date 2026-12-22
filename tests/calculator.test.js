const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const Calculator = require('../calculator.js');

const { run } = Calculator;

test('multiply before add: 2 + 3 × 4 = 14', () => {
  assert.strictEqual(run(['2', '+', '3', '×', '4', '=']).display, '14');
});

test('divide before subtract: 10 - 6 ÷ 2 = 7', () => {
  assert.strictEqual(run(['1', '0', '-', '6', '÷', '2', '=']).display, '7');
});

test('keyboard style * and / map to × and ÷', () => {
  assert.strictEqual(run(['8', '/', '2', '*', '3', '=']).display, '12');
});

test('decimals: 1.5 + 2.25 = 3.75', () => {
  assert.strictEqual(run(['1', '.', '5', '+', '2', '.', '2', '5', '=']).display, '3.75');
});

test('a number cannot contain a second decimal point', () => {
  assert.strictEqual(run(['1', '.', '5', '.', '2']).display, '1.52');
});

test('decimal point first gives a leading zero', () => {
  assert.strictEqual(run(['.', '5']).display, '0.5');
});

test('0.1 + 0.2 shows 0.3', () => {
  assert.strictEqual(run(['0', '.', '1', '+', '0', '.', '2', '=']).display, '0.3');
});

test('plus/minus turns 5 into -5 and back to 5', () => {
  let s = run(['5']).state;
  s = Calculator.toggleSign(s);
  assert.strictEqual(Calculator.getDisplay(s), '-5');
  s = Calculator.toggleSign(s);
  assert.strictEqual(Calculator.getDisplay(s), '5');
});

test('plus/minus on a result flips the result', () => {
  assert.strictEqual(run(['2', '+', '3', '=', '±']).display, '-5');
});

test('plus/minus value is used in the calculation', () => {
  assert.strictEqual(run(['5', '±', '+', '2', '=']).display, '-3');
});

test('percent after +: 50 + 10% = 55', () => {
  assert.strictEqual(run(['5', '0', '+', '1', '0', '%', '=']).display, '55');
});

test('percent after -: 50 - 10% = 45', () => {
  assert.strictEqual(run(['5', '0', '-', '1', '0', '%', '=']).display, '45');
});

test('percent after ×: 200 × 10% = 20', () => {
  assert.strictEqual(run(['2', '0', '0', '×', '1', '0', '%', '=']).display, '20');
});

test('percent after ÷: 200 ÷ 10% = 2000', () => {
  assert.strictEqual(run(['2', '0', '0', '÷', '1', '0', '%', '=']).display, '2000');
});

test('percent alone: 10% = 0.1', () => {
  assert.strictEqual(run(['1', '0', '%']).display, '0.1');
});

test('percent after + uses everything to the left with precedence', () => {
  // a = 2 + 3 × 4 = 14; 14 + 50% = 21
  assert.strictEqual(run(['2', '+', '3', '×', '4', '+', '5', '0', '%', '=']).display, '21');
});

test('divide by zero shows the message without throwing', () => {
  let result;
  assert.doesNotThrow(() => {
    result = run(['5', '÷', '0', '=']);
  });
  assert.strictEqual(result.display, 'Cannot divide by zero');
  assert.strictEqual(result.entry, null);
});

test('after divide by zero, the next digit starts fresh', () => {
  assert.strictEqual(run(['5', '÷', '0', '=', '7']).display, '7');
  assert.strictEqual(run(['5', '÷', '0', '=', '7', '+', '1', '=']).display, '8');
});

test('after divide by zero, C starts fresh', () => {
  assert.strictEqual(run(['5', '÷', '0', '=', 'C']).display, '0');
});

test('scientific notation: 999999999999 × 1000', () => {
  const keys = '999999999999'.split('').concat(['×', '1', '0', '0', '0', '=']);
  assert.strictEqual(run(keys).display, '9.99999999999e+14');
});

test('formatNumber rounds to 12 significant digits and uses e-notation', () => {
  assert.strictEqual(Calculator.formatNumber(1234567890120000), '1.23456789012e+15');
  assert.strictEqual(Calculator.formatNumber(1e12), '1e+12');
  assert.strictEqual(Calculator.formatNumber(999999999999), '999999999999');
  assert.strictEqual(Calculator.formatNumber(0.0000001), '1e-7');
  assert.strictEqual(Calculator.formatNumber(0.000001), '0.000001');
  assert.strictEqual(Calculator.formatNumber(0), '0');
  assert.strictEqual(Calculator.formatNumber(1 / 3), '0.333333333333');
});

test('backspace removes the last entered character', () => {
  assert.strictEqual(run(['1', '2', '3', 'Backspace']).display, '12');
  assert.strictEqual(run(['1', 'Backspace']).display, '0');
  assert.strictEqual(run(['5', '±', 'Backspace']).display, '0');
});

test('backspace after an operator removes the operator', () => {
  const r = run(['1', '2', '+', 'Backspace', '3']);
  assert.strictEqual(r.display, '123');
  assert.strictEqual(Calculator.getExpression(r.state), '');
});

test('C clears the entry and the expression', () => {
  const r = run(['1', '2', '+', '3', 'C']);
  assert.strictEqual(r.display, '0');
  assert.deepStrictEqual(r.state.tokens, []);
  assert.strictEqual(Calculator.getExpression(r.state), '');
});

test('an operator right after another replaces it', () => {
  assert.strictEqual(run(['6', '+', '×', '2', '=']).display, '12');
});

test('equals ignores a trailing operator', () => {
  assert.strictEqual(run(['2', '+', '3', '×', '=']).display, '5');
});

test('after a result, a digit starts a new number', () => {
  assert.strictEqual(run(['2', '+', '3', '=', '4']).display, '4');
});

test('after a result, an operator continues from it', () => {
  assert.strictEqual(run(['2', '+', '3', '=', '×', '2', '=']).display, '10');
});

test('equals returns a history entry with expression and result', () => {
  assert.deepStrictEqual(run(['2', '+', '3', '×', '4', '=']).entry, {
    expression: '2 + 3 × 4',
    result: '14'
  });
});

test('history keeps the 10 most recent, newest first', () => {
  let history = [];
  for (let i = 1; i <= 11; i++) {
    history = Calculator.addToHistory(history, { expression: i + ' + 0', result: String(i) });
  }
  assert.strictEqual(history.length, 10);
  assert.strictEqual(history[0].result, '11');
  assert.strictEqual(history[9].result, '2');
});

test('useValue puts a history result into the display as the current number', () => {
  let s = Calculator.useValue(Calculator.createState(), '14');
  assert.strictEqual(Calculator.getDisplay(s), '14');
  s = Calculator.inputOperator(s, '+');
  s = Calculator.inputDigit(s, '1');
  assert.strictEqual(Calculator.equals(s).state.current, '15');
});

test('calculator.js has no DOM access', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'calculator.js'), 'utf8');
  assert.ok(!/\bdocument\b/.test(src));
});

test('index.html loads scripts without type="module"', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!/type\s*=\s*["']module["']/i.test(html));
  assert.ok(/<script src="calculator.js"><\/script>/.test(html));
});
