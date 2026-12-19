/*
  Publications: reads the five tabs of the lab's Google Sheet and renders
  them. If the sheet cannot be reached, the copy in data/publications.json
  is shown instead.
*/
(() => {
  const CFG = window.EMC_SHEET || { SHEET_ID: "", TABS: {} };
  const LABELS = {
    international_journal: "International Journal",
    domestic_journal: "Domestic Journal",
    international_conference: "International Conference",
    domestic_conference: "Domestic Conference",
    patent: "Registered Patent",
  };
  const KEYS = Object.keys(LABELS);
  // sheet header -> field
  const HEAD = {
    no: "no", "번호": "no", year: "year", "연도": "year", authors: "authors", author: "authors", "저자": "authors",
    title: "title", "제목": "title", "논문명": "title", journal: "venue", conference: "venue", venue: "venue", "학술지": "venue", "학회": "venue",
    volume: "volume", vol: "volume", issue: "issue", "no.": "issue", pages: "pages", page: "pages", date: "date", "날짜": "date",
    location: "location", "장소": "location", note: "note", "비고": "note", link: "link", doi: "link", url: "link",
    inventors: "inventors", "발명자": "inventors", country: "country", "국가": "country", "application no": "application_no", "출원번호": "application_no",
    "registration no": "registration_no", "등록번호": "registration_no", "발명 명칭": "title", assignee: "assignee", "발명 기관": "assignee",
    filed: "filed", "출원일자": "filed", registered: "registered", "등록일자": "registered", status: "status", "특허 상태": "status",
    "patent firm": "firm", "특허 사무소": "firm",
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function parseCSV(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c !== "\r") cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function toRecords(rows) {
    if (!rows.length) return [];
    const head = rows[0].map((h) => HEAD[h.trim().toLowerCase()] || null);
    return rows.slice(1).map((r) => { const o = {}; head.forEach((k, i) => { if (k) o[k] = (r[i] || "").trim(); }); return o; })
      .filter((o) => o.title);
  }
  async function fromSheet(key) {
    const url = `https://docs.google.com/spreadsheets/d/${CFG.SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(CFG.TABS[key])}`;
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    const t = await r.text();
    if (/^\s*</.test(t)) throw new Error("not public");
    return toRecords(parseCSV(t));
  }
  async function loadAll() {
    let data = null, source = "file";
    if (CFG.SHEET_ID) {
      try {
        const parts = await Promise.all(KEYS.map(fromSheet));
        if (parts.some((p) => p.length)) { data = {}; KEYS.forEach((k, i) => (data[k] = parts[i])); source = "sheet"; }
      } catch (e) { console.warn("Google Sheet not reachable, using data/publications.json", e); }
    }
    if (!data) data = await (await fetch("/data/publications.json")).json();
    return { data, source };
  }
  const yearOf = (r) => (String(r.year || r.registered || r.filed || r.date || "").match(/(19|20)\d\d/) || [""])[0];
  function sortRows(rows, key) {
    const n = (r) => parseFloat(r.no) || 0;
    const d = (r) => String(key === "patent" ? r.filed || r.registered || "" : r.date || "").replace(/\D/g, "");
    return rows.slice().sort((a, b) => (yearOf(b) || 0) - (yearOf(a) || 0) || n(b) - n(a) || d(b).localeCompare(d(a)));
  }
  // KIEES conference sites that exist (<year><season>.kiees.or.kr); the venue name links to that conference's programme page.
  const KIEES = ["2021summer", "2021winter", "2022summer", "2023summer", "2023winter", "2024summer", "2024winter", "2024fall", "2025summer", "2025winter", "2026summer", "2026winter"];
  function programLink(r) {
    const v = String(r.venue || "").replace(/\s/g, "");
    if (!v.includes("한국전자파학회") || /워크|생체/.test(v)) return "";
    const season = v.includes("하계") ? "summer" : v.includes("동계") ? "winter" : v.includes("추계") ? "fall" : "";
    const host = yearOf(r) + season;
    return season && KIEES.includes(host) ? `https://${host}.kiees.or.kr/html/?pmode=program` : "";
  }
  function pubItem(r, i, total) {
    const bits = [];
    const prog = programLink(r);
    if (r.venue) bits.push(prog ? `<a href="${prog}" target="_blank" rel="noopener" title="Conference programme"><em>${esc(r.venue)}</em></a>` : `<em>${esc(r.venue)}</em>`);
    const vi = [r.volume && `vol. ${esc(r.volume)}`, r.issue && `no. ${esc(r.issue)}`, r.pages && `pp. ${esc(r.pages)}`].filter(Boolean).join(", ");
    if (vi) bits.push(vi);
    if (r.location) bits.push(esc(r.location));
    if (r.date) bits.push(esc(r.date)); else if (r.year) bits.push(esc(r.year));
    const badge = r.note ? ` <span class="emc-badge">${esc(r.note)}</span>` : "";
    // Only web addresses become links, so a sheet cell can never put a "javascript:" address on the page.
    const link = /^https?:\/\//i.test(r.link || "") ? r.link : "";
    const title = link ? `<a class="emc-pub-title" href="${esc(link)}" target="_blank" rel="noopener">${esc(r.title)}</a>` : `<span class="emc-pub-title">${esc(r.title)}</span>`;
    return `<li class="emc-pub"><span class="emc-pub-no">${esc(r.no ? Math.round(parseFloat(r.no)) || r.no : total - i)}</span><div>${title}${badge}${r.authors ? `<div class="emc-pub-meta">${esc(r.authors)}</div>` : ""}${bits.length ? `<div class="emc-pub-meta emc-pub-venue">${bits.join(" · ")}</div>` : ""}</div></li>`;
  }
  function patentTable(rows) {
    return `<div class="emc-table-wrap"><table class="emc-table"><thead><tr><th>Title</th><th>Inventors</th><th>Country</th><th>Application no.</th><th>Registration no.</th><th>Filed</th><th>Registered</th><th>Status</th></tr></thead><tbody>${rows
      .map((r) => `<tr><td><b>${esc(r.title)}</b>${r.assignee ? `<br><span class="emc-pub-meta">${esc(r.assignee)}</span>` : ""}</td><td>${esc(r.inventors)}</td><td>${esc(r.country)}</td><td>${esc(r.application_no)}</td><td>${esc(r.registration_no)}</td><td>${esc(r.filed)}</td><td>${esc(r.registered)}</td><td>${esc(r.status)}</td></tr>`).join("")}</tbody></table></div>`;
  }

  async function init() {
    const tabs = document.getElementById("pub-tabs");
    const counts = document.querySelectorAll("[data-count]");
    if (!tabs && !counts.length) return;
    let res;
    try { res = await loadAll(); } catch (e) { const l = document.getElementById("pub-list"); if (l) l.innerHTML = '<p class="emc-empty">Publications could not be loaded.</p>'; return; }
    const { data, source } = res;
    counts.forEach((el) => { const k = el.dataset.count; if (data[k]) el.textContent = data[k].length; });
    const home = document.getElementById("home-pubs");
    if (home && source === "sheet") { const rows = sortRows(data.international_journal, "international_journal").slice(0, 4);
      home.innerHTML = rows.map((r) => `<li class="emc-pub"><span class="emc-pub-no">${esc(yearOf(r))}</span><div><span class="emc-pub-title">${esc(r.title)}</span><div class="emc-pub-meta">${esc(r.authors)}</div>${r.venue ? `<div class="emc-pub-meta emc-pub-venue"><em>${esc(r.venue)}</em></div>` : ""}</div></li>`).join(""); }
    if (!tabs) return;
    const list = document.getElementById("pub-list"), years = document.getElementById("pub-years"), search = document.getElementById("pub-search");
    const CUT = 2020, label = (y) => (!y ? "Other" : +y <= CUT ? `${CUT} and earlier` : y), slug = (l) => l.split(" ")[0];
    let active = KEYS.includes(location.hash.slice(1)) ? location.hash.slice(1) : KEYS[0];
    tabs.innerHTML = KEYS.map((k) => `<button type="button" role="tab" data-key="${k}">${LABELS[k]}<small>${(data[k] || []).length}</small></button>`).join("");
    // Search: every word typed must appear somewhere in the entry (title, authors, venue, year ...),
    // in any order; punctuation and letter case are ignored, so "lee jinwook" finds "Jinwook Lee".
    const norm = (t) => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const hay = new WeakMap();
    const text = (r) => { if (!hay.has(r)) hay.set(r, " " + norm(Object.values(r).join(" ")) + " "); return hay.get(r); };
    const hit = (r, words) => words.every((w) => text(r).includes(w));
    function render(ev) {
      const words = norm(search.value).split(" ").filter(Boolean), q = words.length > 0;
      // While searching, each tab shows how many of its entries match; typing moves to the first tab that has any.
      const found = {}; KEYS.forEach((k) => (found[k] = q ? (data[k] || []).filter((r) => hit(r, words)).length : (data[k] || []).length));
      if (q && ev && ev.type === "input" && !found[active]) { const k = KEYS.find((x) => found[x]); if (k) { active = k; history.replaceState(null, "", "#" + active); } }
      tabs.querySelectorAll("button").forEach((b) => { b.setAttribute("aria-selected", b.dataset.key === active); b.querySelector("small").textContent = found[b.dataset.key]; b.classList.toggle("emc-tab-none", q && !found[b.dataset.key]); });
      let rows = sortRows(data[active] || [], active);
      const total = rows.length;
      rows = rows.map((r, i) => [r, i]).filter(([r]) => !q || hit(r, words));
      const groups = new Map();
      rows.forEach((x) => { const y = label(yearOf(x[0])); if (!groups.has(y)) groups.set(y, []); groups.get(y).push(x); });
      years.innerHTML = '<span class="omni-label">Year</span>' + [...groups.keys()].map((y) => `<a href="#year-${slug(y)}">${y}</a>`).join("");
      if (!rows.length) { list.innerHTML = '<p class="emc-empty">No matching entries.</p>'; return; }
      list.innerHTML = [...groups].map(([y, items]) => `<h2 id="year-${slug(y)}" class="omni-year">${y}</h2>` +
        (active === "patent" ? patentTable(items.map((x) => x[0])) : `<ol class="emc-pub-list">${items.map(([r, i]) => pubItem(r, i, total)).join("")}</ol>`)).join("");
    }
    tabs.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b) return; active = b.dataset.key; history.replaceState(null, "", "#" + active); render(); });
    search.addEventListener("input", render);
    render();
  }
  window.addEventListener("DOMContentLoaded", init);
})();
