/*
 * Calculator logic. No DOM access: this file runs in the browser (as the
 * global `Calculator`) and in Node (via module.exports) for unit tests.
 *
 * State is a plain object and every function returns a new state:
 *   tokens         completed parts of the expression, e.g. ['2', '+', '3', '×']
 *   current        the number being entered, as a string ('' when none)
 *   overwrite      true after = or %, so the next digit starts a new number
 *   error          error text shown in the display, or null
 *   lastExpression the expression that produced the shown result, or ''
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Calculator = api;
  }
})(this, function () {
  'use strict';

  var DIVIDE_BY_ZERO = 'Cannot divide by zero';
  var PRECISION = 12;
  var HISTORY_LIMIT = 10;
  var OPERATORS = ['+', '-', '×', '÷'];

  function DivideByZeroError() {
    this.message = DIVIDE_BY_ZERO;
  }

  function createState() {
    return { tokens: [], current: '', overwrite: false, error: null, lastExpression: '' };
  }

  function copy(state) {
    return {
      tokens: state.tokens.slice(),
      current: state.current,
      overwrite: state.overwrite,
      error: state.error,
      lastExpression: state.lastExpression
    };
  }

  function isOperator(token) {
    return OPERATORS.indexOf(token) !== -1;
  }

  // Round to 12 significant digits to remove floating-point noise.
  function round(value) {
    if (value === 0) return 0;
    return Number(value.toPrecision(PRECISION));
  }

  // Format a number for display: rounded, and in scientific notation when
  // it is 1e12 or more, or nonzero and below 1e-6.
  function formatNumber(value) {
    var rounded = round(value);
    if (Object.is(rounded, -0)) rounded = 0;
    var abs = Math.abs(rounded);
    if (abs >= 1e12 || (abs !== 0 && abs < 1e-6)) {
      var parts = rounded.toExponential(PRECISION - 1).split('e');
      var mantissa = parts[0].replace(/\.?0+$/, '');
      return mantissa + 'e' + parts[1];
    }
    return String(rounded);
  }

  // Evaluate a list like ['2', '+', '3', '×', '4'] with × and ÷ before + and -.
  // Throws DivideByZeroError when dividing by zero.
  function evaluate(tokens) {
    if (tokens.length === 0) return 0;
    var terms = [Number(tokens[0])];
    var ops = [];
    for (var i = 1; i < tokens.length; i += 2) {
      var op = tokens[i];
      var num = Number(tokens[i + 1]);
      if (op === '×') {
        terms[terms.length - 1] = terms[terms.length - 1] * num;
      } else if (op === '÷') {
        if (num === 0) throw new DivideByZeroError();
        terms[terms.length - 1] = terms[terms.length - 1] / num;
      } else {
        ops.push(op);
        terms.push(num);
      }
    }
    var result = terms[0];
    for (var j = 0; j < ops.length; j++) {
      result = ops[j] === '+' ? result + terms[j + 1] : result - terms[j + 1];
    }
    return result;
  }

  function withError(message) {
    var next = createState();
    next.error = message;
    return next;
  }

  function inputDigit(state, digit) {
    var next = state.error ? createState() : copy(state);
    if (next.overwrite) {
      next.current = '';
      next.overwrite = false;
      next.lastExpression = '';
    }
    if (next.current === '0') {
      next.current = digit;
    } else if (next.current === '-0') {
      next.current = '-' + digit;
    } else {
      next.current += digit;
    }
    return next;
  }

  function inputDecimal(state) {
    var next = state.error ? createState() : copy(state);
    if (next.overwrite) {
      next.current = '';
      next.overwrite = false;
      next.lastExpression = '';
    }
    if (next.current.indexOf('.') !== -1) return state;
    if (next.current === '' || next.current === '-') {
      next.current += '0';
    }
    next.current += '.';
    return next;
  }

  function inputOperator(state, op) {
    if (state.error || !isOperator(op)) return state;
    var next = copy(state);
    next.overwrite = false;
    next.lastExpression = '';
    if (next.current === '') {
      if (next.tokens.length === 0) {
        next.tokens = ['0', op];
      } else {
        next.tokens[next.tokens.length - 1] = op;
      }
      return next;
    }
    next.tokens.push(next.current, op);
    next.current = '';
    return next;
  }

  function toggleSign(state) {
    if (state.error || state.current === '') return state;
    var next = copy(state);
    next.current = next.current.charAt(0) === '-' ? next.current.slice(1) : '-' + next.current;
    return next;
  }

  // a + b% -> a + a*b/100 (same for -); after × or ÷, or alone: b/100.
  function percent(state) {
    if (state.error || state.current === '') return state;
    var b = Number(state.current);
    var tokens = state.tokens;
    var value;
    var lastOp = tokens.length ? tokens[tokens.length - 1] : null;
    if (lastOp === '+' || lastOp === '-') {
      var a;
      try {
        a = evaluate(tokens.slice(0, -1));
      } catch (e) {
        if (e instanceof DivideByZeroError) return withError(DIVIDE_BY_ZERO);
        throw e;
      }
      value = (a * b) / 100;
    } else {
      value = b / 100;
    }
    var next = copy(state);
    next.current = formatNumber(value);
    next.overwrite = true;
    return next;
  }

  function clear() {
    return createState();
  }

  function backspace(state) {
    if (state.error) return createState();
    if (state.overwrite) return state;
    var next = copy(state);
    if (next.current !== '') {
      next.current = next.current.slice(0, -1);
      if (next.current === '-') next.current = '';
      return next;
    }
    if (next.tokens.length > 0) {
      next.tokens.pop();
      next.current = next.tokens.pop() || '';
    }
    return next;
  }

  // Returns { state, entry } where entry is { expression, result } for the
  // history, or null when nothing was calculated.
  function equals(state) {
    if (state.error) return { state: state, entry: null };
    var tokens = state.tokens.slice();
    if (state.current !== '') {
      tokens.push(state.current);
    } else if (tokens.length > 0) {
      tokens.pop();
    }
    if (tokens.length < 3) return { state: state, entry: null };

    var expression = tokens
      .map(function (t) {
        return isOperator(t) ? t : formatNumber(Number(t));
      })
      .join(' ');
    var value;
    try {
      value = evaluate(tokens);
    } catch (e) {
      if (e instanceof DivideByZeroError) {
        return { state: withError(DIVIDE_BY_ZERO), entry: null };
      }
      throw e;
    }
    var result = formatNumber(value);
    var next = createState();
    next.current = result;
    next.overwrite = true;
    next.lastExpression = expression + ' =';
    return { state: next, entry: { expression: expression, result: result } };
  }

  // Put a value (e.g. from history) into the display as the current number.
  function useValue(state, value) {
    var next = state.error ? createState() : copy(state);
    next.current = String(value);
    next.overwrite = true;
    next.lastExpression = '';
    return next;
  }

  // Main display text.
  function getDisplay(state) {
    if (state.error) return state.error;
    if (state.current !== '') return state.current;
    for (var i = state.tokens.length - 1; i >= 0; i--) {
      if (!isOperator(state.tokens[i])) return state.tokens[i];
    }
    return '0';
  }

  // Smaller expression line shown above the display.
  function getExpression(state) {
    if (state.error) return '';
    if (state.lastExpression) return state.lastExpression;
    return state.tokens.join(' ');
  }

  // Newest first, at most `limit` (default 10) entries.
  function addToHistory(history, entry, limit) {
    var max = limit || HISTORY_LIMIT;
    return [entry].concat(history).slice(0, max);
  }

  // Convenience for tests: run a sequence of keys like ['2', '+', '3', '='].
  function run(keys, state) {
    var s = state || createState();
    var lastEntry = null;
    keys.forEach(function (key) {
      if (/^[0-9]$/.test(key)) s = inputDigit(s, key);
      else if (key === '.') s = inputDecimal(s);
      else if (key === '*') s = inputOperator(s, '×');
      else if (key === '/') s = inputOperator(s, '÷');
      else if (isOperator(key)) s = inputOperator(s, key);
      else if (key === '%') s = percent(s);
      else if (key === '±') s = toggleSign(s);
      else if (key === 'C') s = clear();
      else if (key === 'Backspace') s = backspace(s);
      else if (key === '=') {
        var out = equals(s);
        s = out.state;
        if (out.entry) lastEntry = out.entry;
      } else throw new Error('Unknown key: ' + key);
    });
    return { state: s, display: getDisplay(s), entry: lastEntry };
  }

  return {
    DIVIDE_BY_ZERO: DIVIDE_BY_ZERO,
    HISTORY_LIMIT: HISTORY_LIMIT,
    createState: createState,
    inputDigit: inputDigit,
    inputDecimal: inputDecimal,
    inputOperator: inputOperator,
    toggleSign: toggleSign,
    percent: percent,
    clear: clear,
    backspace: backspace,
    equals: equals,
    useValue: useValue,
    getDisplay: getDisplay,
    getExpression: getExpression,
    addToHistory: addToHistory,
    evaluate: evaluate,
    formatNumber: formatNumber,
    run: run
  };
});
