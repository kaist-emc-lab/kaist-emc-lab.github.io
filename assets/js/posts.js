/* News / Gallery posts written through the lab's write page (Google Sheet tabs "News" and "Gallery").
   They are merged into the archived static lists, the home page "Latest news", and shown on /news/post/ and /gallery/post/. */
(function () {
  const CFG = window.EMC_SHEET || {};
  const TABS = CFG.POST_TABS || {};
  const CUT = 2021;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const CATS = [["Awards", /수상|award|장학금|표창|선임|fellow|prize|우수/i], ["People", /졸업|defense|디펜스|임용|입학|신입|환영|교수 임용|취임/i],
    ["Papers", /논문|게재|paper|accepted|publish/i], ["Events", /학회|참석|conference|symposium|워크샵|workshop|세미나|seminar|방문/i]];
  const cat = (t) => (CATS.find((c) => c[1].test(t)) || ["News"])[0];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const img = (v, w) => (/^https?:/.test(v) ? v : `https://lh3.googleusercontent.com/d/${encodeURIComponent(v)}=w${w}`);
  const md = (d) => `${MON[+d.slice(5, 7) - 1] || ""} ${+d.slice(8, 10) || ""}`.trim();
  const url = (board, id) => `/${board}/post/#${encodeURIComponent(id)}`;
  // Posts already copied into the site by tools/sync_sheet.py have a normal page (/news/<id>/) and are in the static list.
  const baked = (board, id) => !!document.querySelector(`a[href="/${board}/${encodeURIComponent(id)}/"]`);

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
  async function load(board) {
    if (!CFG.SHEET_ID || !TABS[board]) return [];
    try {
      const r = await fetch(`https://docs.google.com/spreadsheets/d/${CFG.SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(TABS[board])}`, { cache: "no-store" });
      if (!r.ok) return [];
      const t = await r.text();
      if (t.trim().startsWith("<")) return [];
      // columns: ID, Date, Title, Body, Images, Created
      return parseCSV(t).map((c) => ({ id: (c[0] || "").trim(), date: (c[1] || "").trim().replace(/[./]/g, "-"), title: (c[2] || "").trim(), body: c[3] || "",
        images: (c[4] || "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean) }))
        .filter((p) => p.id && p.id !== "ID" && p.title && /^\d{4}-\d{2}-\d{2}$/.test(p.date))
        .sort((a, b) => b.date.localeCompare(a.date));
    } catch (e) { return []; }
  }

  /* ---------- list pages ---------- */
  function group(year, listHtml) {
    const label = +year > CUT ? String(year) : `${CUT} and earlier`, key = label.split(" ")[0];
    let h = document.getElementById("y-" + key);
    if (!h) {
      const wrap = document.querySelector(".omni-pub-layout > div:last-child"), nav = document.querySelector(".omni-year-nav");
      if (!wrap || !nav) return null;
      h = document.createElement("h2"); h.id = "y-" + key; h.className = "omni-year"; h.textContent = label;
      if (wrap.querySelector("h2.emc-yfold")) foldable(h, false);
      const hs = [...wrap.querySelectorAll("h2.omni-year")], before = hs.find((x) => (parseInt(x.id.slice(2), 10) || 0) < +key);
      const box = document.createElement("div"); box.innerHTML = listHtml; const list = box.firstChild;
      wrap.insertBefore(h, before || null); wrap.insertBefore(list, before || null);
      const a = document.createElement("a"); a.href = "#y-" + key; a.textContent = label;
      const links = [...nav.querySelectorAll("a")], nb = links.find((x) => (parseInt(x.getAttribute("href").slice(3), 10) || 0) < +key);
      nav.insertBefore(a, nb || null);
      return list;
    }
    return h.nextElementSibling;
  }
  function place(list, node, date) {
    const before = [...list.children].find((x) => (x.dataset.date || "") <= date);
    list.insertBefore(node, before || null);
  }
  function fromHtml(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; }

  async function newsList() {
    (await load("news")).reverse().forEach((p) => {
      if (baked("news", p.id)) { retitle("news", p); return redate("news", p); }
      const list = group(p.date.slice(0, 4), '<ol class="omni-news-list"></ol>'); if (!list) return;
      const inYear = +p.date.slice(0, 4) > CUT;
      const th = p.images[0] ? `<img src="${esc(img(p.images[0], 400))}" alt="" loading="lazy">` : (document.querySelector(".emc-ph") || { outerHTML: "" }).outerHTML;
      place(list, fromHtml(`<li data-date="${p.date}"><span class="omni-news-date">${inYear ? md(p.date) : md(p.date) + ", " + p.date.slice(0, 4)}</span><a class="omni-news-thumb" href="${url("news", p.id)}" tabindex="-1" aria-hidden="true">${th}</a><span class="omni-news-text"><span class="omni-pill">${cat(p.title)}</span><a class="omni-news-title" href="${url("news", p.id)}">${esc(p.title)}</a></span></li>`), p.date);
    });
  }
  async function galleryList() {
    (await load("gallery")).reverse().forEach((p) => {
      if (baked("gallery", p.id)) { retitle("gallery", p); return redate("gallery", p); }
      const list = group(p.date.slice(0, 4), '<div class="emc-gal"></div>'); if (!list) return;
      const th = p.images[0] ? `<img src="${esc(img(p.images[0], 600))}" alt="" loading="lazy">` : (document.querySelector(".emc-ph") || { outerHTML: "" }).outerHTML;
      place(list, fromHtml(`<a href="${url("gallery", p.id)}" data-date="${p.date}"><span class="th">${th}</span><span class="dt">${p.date} · ${p.images.length} photos</span><span class="tt">${esc(p.title)}</span></a>`), p.date);
    });
  }
  async function homeNews() {
    const box = document.querySelector(".omni-news-cards"); if (!box) return;
    const PH = '<span class="emc-ph"><img src="/assets/img/emc-logo.png" alt=""></span>';
    (await load("news")).reverse().forEach((p) => {
      if (baked("news", p.id)) return retitle("news", p);
      const cards = [...box.children], before = cards.find((x) => (x.dataset.date || "") <= p.date);
      if (!before) return;
      box.insertBefore(fromHtml(`<a class="omni-news-card" href="${url("news", p.id)}" data-date="${p.date}"><span class="omni-news-img">${p.images[0] ? `<img src="${esc(img(p.images[0], 800))}" alt="" loading="lazy">` : PH}</span><span class="omni-news-meta"><span>${MON[+p.date.slice(5, 7) - 1]} ${p.date.slice(0, 4)}</span><span class="omni-pill">${cat(p.title)}</span></span><span class="omni-news-title">${esc(p.title)}</span><span class="omni-news-more">Read more →</span></a>`), before);
      box.lastElementChild.remove();
    });
  }

  /* ---------- single post ---------- */
  async function single(el) {
    const board = el.dataset.board, id = decodeURIComponent(location.hash.slice(1));
    // Once the daily sync has given this post its own page, send old /post/#id links there.
    if (/^[A-Za-z0-9_-]+$/.test(id)) {
      try { const r = await fetch(`/${board}/${id}/`, { method: "HEAD" }); if (r.ok) return location.replace(`/${board}/${id}/`); } catch (e) {}
    }
    const posts = await load(board), i = posts.findIndex((p) => p.id === id), p = posts[i];
    const h1 = document.querySelector(".omni-intro h1");
    if (!p) { h1.textContent = "Post not found"; el.innerHTML = `<p><a href="/${board}/">Back to the list</a></p>`; return; }
    const name = board === "news" ? "News" : "Gallery";
    document.title = `${p.title} | KAIST EMC Lab`;
    h1.textContent = p.title;
    document.querySelector(".omni-intro .omni-kicker").textContent = `${name} · ${p.date}`;
    const cr = document.querySelector(".omni-crumbs"); if (cr) cr.innerHTML = `<a href="/${board}/">${name}</a> / ${p.date}`;
    const paras = p.body.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)
      .map((s) => `<p>${esc(s).replace(/\n/g, "<br>").replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</p>`).join("");
    const imgs = p.images.map((v) => `<a href="${esc(img(v, 2400))}" target="_blank" rel="noopener"><img src="${esc(img(v, 1600))}" alt="${esc(p.title)}" loading="lazy"></a>`).join("");
    el.innerHTML = paras + (imgs ? `<div class="emc-post-imgs">${imgs}</div>` : "");
    const nav = document.getElementById("emc-dyn-nav");
    if (nav) {
      const older = posts[i + 1], newer = posts[i - 1];
      const card = (q, cls, label) => q ? `<a class="emc-pn ${cls}" href="${url(board, q.id)}"><span class="emc-pn-label">${label}</span><span class="emc-pn-title">${esc(q.title)}</span></a>` : '<span class="emc-pn-empty"></span>';
      nav.innerHTML = card(older, "prev", "Previous") + `<a class="emc-pn-list" href="/${board}/">List</a>` + card(newer, "next", "Next");
    }
  }

  function writeLink() {
    const a = document.getElementById("emc-write");
    if (a && CFG.WRITE_URL) { a.href = CFG.WRITE_URL; a.hidden = false; }
  }

  /* ---------- posts already copied into the site: show later edits at once ---------- */
  const lines = (t) => String(t).split("\n").map((x) => x.trim()).filter(Boolean);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // On a copied post's own page: if the sheet row has changed since the nightly copy, show the sheet's version.
  async function refresh(el) {
    const [board, id] = el.dataset.live.split(":");
    let was; try { was = JSON.parse(document.getElementById("emc-baked").textContent); } catch (e) { return; }
    const p = (await load(board)).find((x) => x.id === id); if (!p) return;
    const now = lines(p.body), name = board === "news" ? "News" : "Gallery";
    if (p.title !== was.title || p.date !== was.date) {
      document.title = `${p.title} | KAIST EMC Lab`;
      const h1 = document.querySelector(".omni-intro h1"); if (h1) h1.textContent = p.title;
      const k = document.querySelector(".omni-intro .omni-kicker"); if (k) k.textContent = `${name} · ${p.date}`;
      const cr = document.querySelector(".omni-crumbs"); if (cr) cr.innerHTML = `<a href="/${board}/">${name}</a> / ${p.date}`;
    }
    if (!same(now, was.lines)) {
      el.querySelectorAll(":scope > p").forEach((x) => x.remove());
      el.insertAdjacentHTML("afterbegin", now.map((t) => `<p>${esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</p>`).join(""));
    }
    if (!same(p.images, was.images)) {
      const old = el.querySelector(".emc-post-imgs"); if (old) old.remove();
      if (p.images.length) el.insertAdjacentHTML("beforeend", `<div class="emc-post-imgs">${p.images.map((v) => `<a href="${esc(img(v, 2400))}" target="_blank" rel="noopener"><img src="${esc(img(v, 1600))}" alt="${esc(p.title)}" loading="lazy"></a>`).join("")}</div>`);
    }
  }
  // In lists: a copied post keeps its place, but an edited title shows at once.
  function retitle(board, p) {
    document.querySelectorAll(`a[href="/${board}/${encodeURIComponent(p.id)}/"]`).forEach((a) => {
      const t = a.matches(".omni-news-title") ? a : a.querySelector(".tt, .omni-news-title");
      if (t && t.textContent !== p.title) t.textContent = p.title;
    });
  }

  // ...and an edited date moves it to the right year and place at once.
  function redate(board, p) {
    const sel = `a[href="/${board}/${encodeURIComponent(p.id)}/"]`;
    const node = board === "gallery" ? document.querySelector(".emc-gal > " + sel) : (document.querySelector("ol.omni-news-list " + sel) || { closest: () => null }).closest("li");
    if (!node || !node.dataset.date || node.dataset.date === p.date) return;
    const list = group(p.date.slice(0, 4), board === "gallery" ? '<div class="emc-gal"></div>' : '<ol class="omni-news-list"></ol>'); if (!list) return;
    if (board === "gallery") { const d = node.querySelector(".dt"); if (d) d.textContent = d.textContent.replace(node.dataset.date, p.date); }
    else { const d = node.querySelector(".omni-news-date"); if (d) d.textContent = +p.date.slice(0, 4) > CUT ? md(p.date) : md(p.date) + ", " + p.date.slice(0, 4); }
    node.dataset.date = p.date; node.remove(); place(list, node, p.date);
  }

  /* ---------- gallery: years open and close ---------- */
  function foldable(h, closed) {
    h.classList.add("emc-yfold"); h.classList.toggle("closed", closed);
    h.setAttribute("role", "button"); h.tabIndex = 0; h.setAttribute("aria-expanded", String(!closed));
  }
  function setFold(h, closed) { h.classList.toggle("closed", closed); h.setAttribute("aria-expanded", String(!closed)); }
  function foldYears() {
    const hs = [...document.querySelectorAll('[data-posts="gallery"] h2.omni-year')];
    if (!hs.length) return;
    hs.forEach((h, i) => foldable(h, i > 0));          // newest year stays open
    const openHash = () => { const t = document.getElementById(location.hash.slice(1)); if (t && t.matches("h2.emc-yfold")) setFold(t, false); };
    document.addEventListener("click", (ev) => {
      const h = ev.target.closest("h2.emc-yfold"); if (h) return setFold(h, !h.classList.contains("closed"));
      const a = ev.target.closest(".omni-year-nav a");
      if (a) { const t = document.getElementById(a.getAttribute("href").slice(1)); if (t && t.matches("h2.emc-yfold")) setFold(t, false); }
    });
    document.addEventListener("keydown", (ev) => {
      if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("h2.emc-yfold")) { ev.preventDefault(); setFold(ev.target, !ev.target.classList.contains("closed")); }
    });
    window.addEventListener("hashchange", openHash); openHash();
  }

  document.addEventListener("DOMContentLoaded", () => {
    writeLink();
    const live = document.querySelector("[data-live]");
    if (live) { refresh(live); return; }
    const dyn = document.getElementById("emc-dyn-post");
    if (dyn) { single(dyn); window.addEventListener("hashchange", () => single(dyn)); return; }
    const kind = document.body.dataset.posts || (document.querySelector("[data-posts]") || { dataset: {} }).dataset.posts;
    if (kind === "news") newsList(); else if (kind === "gallery") { foldYears(); galleryList(); } else homeNews();
  });
})();
