# QuickCalc

A small calculator web app in plain HTML, CSS and JavaScript. No framework, no build step, no network access.

## Open the app

Open `index.html` directly in a browser (double-click it, or drag it into a browser window). Nothing needs to be installed or served.

## Run the tests

Requires Node.js 20 or newer. From the repository root:

```
node --test
```

This runs the unit tests in `tests/` (`*.test.js`) for the calculation logic in `calculator.js`.

## Files

- `index.html` - the page
- `styles.css` - styling and light/dark themes
- `calculator.js` - calculation logic only (no DOM access); a global `Calculator` in the browser, `module.exports` in Node
- `app.js` - UI wiring: buttons, keyboard, history, theme
- `tests/calculator.test.js` - unit tests

## Keyboard

| Key | Action |
|---|---|
| `0`-`9` | digits |
| `.` | decimal point |
| `+` `-` `*` `/` | add, subtract, multiply, divide |
| `%` | percent |
| `Enter` or `=` | equals |
| `Backspace` | delete last character |
| `Escape` | clear |

All buttons can be reached with Tab and pressed with Space. Enter always means equals, except on the theme toggle and history entries, where it activates that control.

## Behaviour notes

- `×` and `÷` are worked out before `+` and `-`.
- Percent: `50 + 10%` = 55 and `50 - 10%` = 45; `200 × 10%` = 20 and `200 ÷ 10%` = 2000; `10%` alone = 0.1.
- Results are rounded to 12 significant digits (`0.1 + 0.2` = `0.3`). Results of 1e12 or more, or nonzero and below 1e-6, are shown in scientific notation.
- Dividing by zero shows `Cannot divide by zero`; the next digit or C starts fresh.
- History keeps the last 10 calculations in memory (newest first). Click an entry to reuse its result.
- The light/dark theme choice is saved in `localStorage`; the first visit follows the system setting.
