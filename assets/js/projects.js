/* Projects: reads the "Ongoing Project" and "Finished Project" tabs of the lab's Google Sheet.
   If the sheet cannot be reached, the list already in the page (from data/projects.json) stays. */
(() => {
  const CFG = window.EMC_SHEET || {};
  if (!CFG.SHEET_ID || !CFG.PROJECT_TABS) return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Both sheet layouts are read: "Title, Sponsor, Start, End" and
  // "Organization, Acronym, Research area, Project name, Start, End" (the extra columns are not shown).
  const HEAD = { title: "title", "project name": "title", "과제명": "title", sponsor: "sponsor", organization: "sponsor", "지원기관": "sponsor", "기관": "sponsor",
    start: "start", "시작일": "start", end: "end", "종료일": "end" };
  function parseCSV(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; } else if (c !== "\r") cur += c; }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  // show every date as YYYY.MM.DD whatever was typed in the sheet
  const fmt = (d) => { const m = String(d || "").trim().match(/^(\d{4})\D+(\d{1,2})(?:\D+(\d{1,2}))?/); return m ? [m[1], m[2].padStart(2, "0")].concat(m[3] ? [m[3].padStart(2, "0")] : []).join(".") : String(d || "").trim(); };
  async function load(tab) {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${CFG.SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`, { cache: "no-store" });
    const t = await r.text();
    if (!r.ok || /^\s*</.test(t)) throw new Error("sheet");
    const rows = parseCSV(t); const head = rows[0].map((h) => HEAD[h.trim().toLowerCase()] || null);
    if (!head.includes("title")) throw new Error("header");
    return rows.slice(1).map((r) => { const o = {}; head.forEach((k, i) => { if (k) o[k] = (r[i] || "").trim(); }); return o; }).filter((o) => o.title);
  }
  // On-going list: a project is shown from its start date on (Korean time), so rows
  // entered ahead of time appear by themselves on the day they begin.
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, ".");
  const started = (p) => { const d = fmt(p.start); return !/^\d{4}\.\d{2}\.\d{2}$/.test(d) || d <= today; };
  const render = (id, rows) => {
    const el = document.getElementById(id), n = document.getElementById(id + "-n");
    if (!el || !rows.length) return;
    el.innerHTML = rows.map((p) => `<li><span><b>${esc(p.title)}</b><br><span class="sp">${esc(p.sponsor)}</span></span><span class="pd">${esc(fmt(p.start))} ~ ${esc(fmt(p.end))}</span></li>`).join("");
    if (n) n.textContent = rows.length;
  };
  window.addEventListener("DOMContentLoaded", async () => {
    // Each tab is handled on its own, so a problem with one does not hold back the other.
    for (const [tab, id] of [[CFG.PROJECT_TABS.ongoing, "proj-ongoing"], [CFG.PROJECT_TABS.finished, "proj-finished"]]) {
      load(tab).then((rows) => render(id, id === "proj-ongoing" ? rows.filter(started) : rows)).catch((e) => console.warn(`Project tab "${tab}" not readable, showing built-in list`, e));
    }
  });
})();
