# Spec: Calculator web app

## Source
1a29d3bd4b71ec79

## Goal
Build a small, good-looking calculator web app that runs in the browser by opening index.html directly, with its calculation logic in a separate, unit-tested script. Deliver it as a release candidate pull request for human review.

## Stack
- Language and framework: plain HTML, CSS and JavaScript, no framework, no backend, no build step (asked for in the email; project-workflow.md defers to the email; the project has no existing code).
- Runtime for tests: Node.js 20 or newer, using the built-in test runner (`node:test`) and `node:assert`. No npm dependencies.
- Install command: none (nothing to install beyond Node.js).
- Build command: none (no build step; open index.html).
- Test command: `node --test` (run from the repository root).
- Test folder: `tests/`, files named `*.test.js` so `node --test` with no arguments finds them by its default pattern.
- File layout:
  - `index.html` - the page
  - `styles.css` - styling and themes
  - `calculator.js` - calculation logic only (no DOM access)
  - `app.js` - UI wiring: buttons, keyboard, history, theme
  - `tests/calculator.test.js` - unit tests for `calculator.js`
  - `README.md`

## Requirements
1. `index.html` opened directly from disk (file://) shows a working calculator with no console errors and no network requests needed.
2. `calculator.js` is loaded with a normal `<script>` tag (not `type="module"`). It exposes its API on a single global object in the browser, and also via `module.exports` when `module` exists, so Node tests can `require` it.
3. `calculator.js` contains no DOM code and can be tested in Node without a browser.
4. Supports add, subtract, multiply and divide with standard operator precedence (multiply and divide before add and subtract).
5. Supports decimal numbers; a number cannot contain more than one decimal point.
6. Plus/minus toggle flips the sign of the number currently being entered (or of the shown result).
7. Percent follows these rules:
   - after `+` or `-`: `a + b%` means `a + a*b/100` (50 + 10% = 55; 50 - 10% = 45)
   - after `×` or `÷`: `b%` means `b/100` (200 × 10% = 20)
   - alone: `b%` means `b/100` (10% = 0.1)
8. C clears the whole current entry and expression; Backspace removes the last entered character.
9. Keyboard: digits 0-9, `.`, `+`, `-`, `*`, `/`, `%`, Enter (and `=`) for equals, Backspace for backspace, Escape for clear.
10. Dividing by zero shows the exact text `Cannot divide by zero` in the display, does not throw an uncaught error, and the next digit or C starts fresh.
11. Results are rounded to 12 significant digits to remove floating-point noise, so 0.1 + 0.2 shows `0.3`.
12. Results whose plain form would need more than 12 digits are shown in scientific notation (for example `1.23456789012e+15`).
13. History panel shows the last 10 completed calculations (expression and result), newest first; the 11th pushes out the oldest.
14. Clicking a history entry (or activating it with Enter/Space when focused) puts its result into the display as the current number.
15. A light/dark theme toggle switches the theme; the choice is stored in `localStorage` and applied on the next visit. If storage is unavailable, the toggle still works for the session without errors.
16. Design: large display, rounded buttons, operators and equals in a clearly different colour from digits, clean modern look.
17. Responsive: usable without horizontal scrolling from 320 px wide phones up to desktop widths.
18. Accessibility: all controls are real `<button>` elements reachable by Tab, each with an accessible name (for example `aria-label="multiply"`), visible focus outline, and the display is announced to screen readers (`aria-live="polite"`).
19. Unit tests cover precedence, decimals, sign toggle, all three percent cases, divide by zero, 0.1 + 0.2, scientific notation, and backspace/clear logic if that logic lives in `calculator.js`.
20. `README.md` explains how to open the app (open index.html) and how to run the tests (`node --test`).
21. Delivered as a pull request with release notes, not merged.

## Pass criteria
1. Does `node --test` from the repository root exit with code 0 and report at least one test in `tests/`?
2. Does `index.html` contain no `type="module"` script tags?
3. Does `calculator.js` reference no `document` or `window.document`?
4. Does the logic return 14 for `2 + 3 × 4`?
5. Does the logic return 55 for `50 + 10%`, 20 for `200 × 10%`, and 0.1 for `10%`?
6. Does the logic produce `0.3` for `0.1 + 0.2`?
7. Does dividing by zero produce `Cannot divide by zero` without throwing an uncaught error?
8. Is a result with more than 12 digits (for example 999999999999 × 1000) shown in scientific notation?
9. Does the logic handle decimals (for example 1.5 + 2.25 = 3.75) and reject a second decimal point in one number?
10. Does the plus/minus toggle turn 5 into -5 and back to 5?
11. Opening index.html directly from disk in a browser, does the calculator work with no console errors?
12. Do keyboard digits, `+ - * /`, Enter, Backspace and Escape all work as described?
13. After 11 calculations, does the history show exactly the 10 most recent?
14. Does clicking a history entry put its result in the display?
15. Does the theme toggle switch light/dark, and is the choice kept after reloading the page?
16. At 320 px width, is the whole calculator visible and usable without horizontal scrolling?
17. Can every button be reached and pressed with the keyboard alone, and does each have an accessible name?
18. Does README.md describe how to open the app and run the tests?
19. Is the work delivered as an open, unmerged pull request with release notes?

## Not included
- Backend, server, accounts, or any network calls.
- Build tools, bundlers, npm packages, or frameworks.
- Scientific functions (square root, powers, trig, memory keys, parentheses).
- History saved across visits (only the theme is remembered).
- Browser end-to-end automated tests (manual browser checks only).
- Deployment or hosting.
- Merging the pull request.

## Assumptions
1. Percent after `-` mirrors `+` (50 - 10% = 45); percent after `÷` uses b/100 (200 ÷ 10% = 2000).
2. For `+`/`-` percent, "a" is the value of everything to the left of that operator, evaluated with precedence.
3. "More than 12 digits": results are rounded to 12 significant digits; scientific notation is used when the absolute value is 1e12 or more, or nonzero and below 1e-6.
4. History is kept in memory only and resets on reload.
5. Pressing an operator right after another operator replaces it; pressing equals with an incomplete expression ignores the trailing operator.
6. After a result, typing a digit starts a new number; typing an operator continues from the result.
7. Default theme on first visit follows the system `prefers-color-scheme`, falling back to light.
8. Test files are named `*.test.js` and run by `node --test` with no arguments, which avoids differences in how Node versions treat directory arguments.
9. Node.js 20 or newer is assumed to be available for tests.
10. Display shows `×` and `÷` symbols, while keyboard `*` and `/` map to them.

## Open questions
None that block the work. Assumptions 1 and 3 are the most likely to differ from what the requester expects; a reviewer should confirm them in the pull request.
