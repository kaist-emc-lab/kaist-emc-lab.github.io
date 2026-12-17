# Publication sheet checker

Finds empty or inconsistent entries in the lab's publication Google Sheet
(journals, conferences, patents).

- `checks.js`: the rules (single source of truth).
- `Code.gs`: Google Apps Script. Paste it into the sheet
  (Extensions > Apps Script), reload, then run **EMC 점검 > 점검 실행**.
  Problem cells turn red (empty cells get a pink background), each gets a note
  with the reason, and a "점검 결과" tab lists everything.
  **빨간 표시 지우기** removes only the marks the script added.
- `run-local.js`: runs the same rules on `data/publications.json`:
  `node tools/sheet-check/run-local.js`

`Code.gs` ends with a pasted copy of `checks.js`. After changing the rules,
rebuild it: keep everything above the `---- checks.js (rules) ----` line and
replace what follows with the new `checks.js`.
