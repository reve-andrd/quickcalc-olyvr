/* UI wiring: buttons, keyboard, history and theme. Logic lives in calculator.js. */
(function () {
  'use strict';

  var Calc = window.Calculator;
  var THEME_KEY = 'quickcalc-theme';

  var state = Calc.createState();
  var history = [];

  var displayEl = document.getElementById('display');
  var expressionEl = document.getElementById('expression');
  var historyList = document.getElementById('history-list');
  var historyEmpty = document.getElementById('history-empty');
  var themeToggle = document.getElementById('theme-toggle');
  var keys = document.querySelector('.keys');

  function render() {
    var text = Calc.getDisplay(state);
    displayEl.textContent = text;
    displayEl.classList.toggle('is-error', !!state.error);
    displayEl.classList.toggle('is-long', text.length > 9);
    expressionEl.textContent = Calc.getExpression(state);
  }

  function renderHistory() {
    historyList.textContent = '';
    historyEmpty.hidden = history.length > 0;
    history.forEach(function (entry) {
      var li = document.createElement('li');
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'history-item';
      button.setAttribute('aria-label', entry.expression + ' equals ' + entry.result + ', use result');
      button.dataset.result = entry.result;

      var expr = document.createElement('span');
      expr.className = 'history-expression';
      expr.textContent = entry.expression + ' =';
      var res = document.createElement('span');
      res.className = 'history-result';
      res.textContent = entry.result;

      button.appendChild(expr);
      button.appendChild(res);
      li.appendChild(button);
      historyList.appendChild(li);
    });
  }

  function doEquals() {
    var out = Calc.equals(state);
    state = out.state;
    if (out.entry) {
      history = Calc.addToHistory(history, out.entry);
      renderHistory();
    }
  }

  function handle(action, value) {
    switch (action) {
      case 'digit': state = Calc.inputDigit(state, value); break;
      case 'decimal': state = Calc.inputDecimal(state); break;
      case 'op': state = Calc.inputOperator(state, value); break;
      case 'sign': state = Calc.toggleSign(state); break;
      case 'percent': state = Calc.percent(state); break;
      case 'clear': state = Calc.clear(); break;
      case 'backspace': state = Calc.backspace(state); break;
      case 'equals': doEquals(); break;
    }
    render();
  }

  keys.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.digit) handle('digit', button.dataset.digit);
    else if (button.dataset.op) handle('op', button.dataset.op);
    else if (button.dataset.action) handle(button.dataset.action);
  });

  historyList.addEventListener('click', function (event) {
    var button = event.target.closest('.history-item');
    if (!button) return;
    state = Calc.useValue(state, button.dataset.result);
    render();
  });

  var KEY_OPS = { '+': '+', '-': '-', '*': '×', '/': '÷' };

  document.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    var key = event.key;
    var target = event.target;

    if (/^[0-9]$/.test(key)) handle('digit', key);
    else if (key === '.' || key === ',') handle('decimal');
    else if (KEY_OPS[key]) handle('op', KEY_OPS[key]);
    else if (key === '%') handle('percent');
    else if (key === 'Enter' || key === '=') {
      // Enter on the theme toggle or a history entry activates that control.
      if (key === 'Enter' && target.closest && target.closest('.history-item, #theme-toggle')) return;
      handle('equals');
    } else if (key === 'Backspace') handle('backspace');
    else if (key === 'Escape') handle('clear');
    else return;

    event.preventDefault();
  });

  // Theme: stored in localStorage when available, otherwise kept for the session.
  function readStoredTheme() {
    try {
      return window.localStorage.getItem(THEME_KEY);
    } catch (e) {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // Storage unavailable: the theme still applies for this session.
    }
  }

  function applyTheme(theme) {
    var dark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.setAttribute('aria-pressed', dark ? 'true' : 'false');
    themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    themeToggle.querySelector('.theme-icon').textContent = dark ? '\u2600' : '\u263E';
  }

  function initialTheme() {
    var stored = readStoredTheme();
    if (stored === 'light' || stored === 'dark') return stored;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    return 'light';
  }

  themeToggle.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    storeTheme(next);
  });

  applyTheme(initialTheme());
  renderHistory();
  render();
})();
