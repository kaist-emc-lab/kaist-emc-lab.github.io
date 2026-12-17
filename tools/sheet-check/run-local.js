// Runs the sheet checks against data/publications.json (a copy of the sheet).
// Usage: node tools/sheet-check/run-local.js [path/to/publications.json]
const fs = require("fs");
const path = require("path");
const { check } = require("./checks.js");

const file = process.argv[2] || path.join(__dirname, "../../data/publications.json");
const data = JSON.parse(fs.readFileSync(file, "utf8"));
let total = 0;
for (const [tab, rows] of Object.entries(data)) {
  const issues = check(tab, rows);
  total += issues.length;
  console.log(`\n## ${tab} (${rows.length} rows, ${issues.length} issues)`);
  for (const x of issues) {
    const r = rows[x.index];
    const id = r.no !== undefined ? `no.${r.no}` : `#${x.index + 1}`;
    console.log(`- ${id} [${x.field}] ${x.reason} | ${String(r.title || "").slice(0, 70)} | "${String(r[x.field] ?? "").slice(0, 60)}"`);
  }
}
console.log(`\nTotal: ${total}`);
