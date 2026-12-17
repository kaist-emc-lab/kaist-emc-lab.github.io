/*
  Gallery: posts written on the website.

  Older posts are static pages built from data/gallery.json. New posts are
  written through the "글쓰기" dialog here: the visitor signs in with Google,
  and an Apps Script web app (tools/gallery-write/Gallery.gs) checks the
  account, saves the photos to the lab's Google Drive and adds a row to the
  "Gallery" tab of the lab spreadsheet. This file reads that tab and shows the
  posts on /gallery/ and /gallery/post/?id=...

  Nothing here is trusted by the server: the account check happens in the
  Apps Script. If GALLERY.CLIENT_ID / ENDPOINT are empty in sheet-config.js,
  the write button is not shown and the page works as before.
*/
(() => {
  const SHEET = window.EMC_SHEET || {};
  const CFG = SHEET.GALLERY || {};
  const TAB = CFG.TAB || "Gallery";
  const MAX_SIDE = 1920, MAX_IMAGES = 30;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const HEAD = { id: "id", date: "date", "날짜": "date", title: "title", "제목": "title", body: "body", "내용": "body", images: "images", "사진": "images" };

  // Drive file id -> image address. Only real file ids are accepted.
  const isId = (id) => /^[A-Za-z0-9_-]{10,}$/.test(id);
  const img = (id, w) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
  const imgAlt = (id, w) => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${w}`;
  const view = (id) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
  // If the first address fails, try the second one once.
  window.emcGalImgFallback = (el) => { if (el.dataset.alt) { const a = el.dataset.alt; delete el.dataset.alt; el.src = a; } };
  const imgTag = (id, w, alt) => `<img src="${img(id, w)}" data-alt="${imgAlt(id, w)}" onerror="emcGalImgFallback(this)" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer">`;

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

  async function loadPosts() {
    if (!SHEET.SHEET_ID) return [];
    const url = `https://docs.google.com/spreadsheets/d/${SHEET.SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(TAB)}`;
    const r = await fetch(url, { cache: "no-store" });
    const t = await r.text();
    if (!r.ok || /^\s*</.test(t)) throw new Error("sheet");
    const rows = parseCSV(t);
    if (!rows.length) return [];
    const head = rows[0].map((h) => HEAD[h.trim().toLowerCase()] || null);
    // When the tab does not exist yet, Google answers with the first tab of the
    // spreadsheet instead. The ID and Images columns tell the two apart.
    if (!head.includes("id") || !head.includes("images") || !head.includes("title")) return [];
    return rows.slice(1).map((r) => { const o = {}; head.forEach((k, i) => { if (k) o[k] = (r[i] || "").trim(); }); return o; })
      .map((o) => ({ ...o, images: o.images.split(/[\s,]+/).filter(isId) }))
      .filter((o) => /^[A-Za-z0-9_-]+$/.test(o.id) && o.title && /^\d{4}-\d{2}-\d{2}$/.test(o.date))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  /* ---------------------------------------------------------------- list */
  const postHref = (p) => `/gallery/post/?id=${encodeURIComponent(p.id)}`;
  function cardHTML(p) {
    const th = p.images.length ? imgTag(p.images[0], 600, "") : '<span class="emc-ph"><img src="/assets/img/emc-logo.png" alt=""></span>';
    return `<a href="${postHref(p)}" data-gal-id="${esc(p.id)}"><span class="th">${th}</span><span class="dt">${esc(p.date)} · ${p.images.length} photos</span><span class="tt">${esc(p.title)}</span></a>`;
  }
  function addCard(p) {
    const wrap = document.querySelector(".omni-pub-layout > div:not(.omni-year-nav)");
    const nav = document.querySelector(".omni-year-nav");
    if (!wrap || document.querySelector(`[data-gal-id="${CSS.escape(p.id)}"]`)) return;
    const year = p.date.slice(0, 4);
    // Years at or below the oldest heading share that heading ("2021 and earlier").
    const heads = [...wrap.querySelectorAll("h2.omni-year")];
    const years = heads.map((h) => +h.id.replace("y-", ""));
    const oldest = Math.min(...years);
    let h = document.getElementById("y-" + (+year <= oldest ? oldest : year));
    if (!h) {
      h = document.createElement("h2"); h.id = "y-" + year; h.className = "omni-year"; h.textContent = year;
      const grid = document.createElement("div"); grid.className = "emc-gal";
      const before = heads.find((x) => +x.id.replace("y-", "") < +year) || null;
      wrap.insertBefore(grid, before); wrap.insertBefore(h, grid);
      if (nav) {
        const a = document.createElement("a"); a.href = "#y-" + year; a.textContent = year;
        const links = [...nav.querySelectorAll("a")];
        nav.insertBefore(a, links.find((x) => +x.hash.replace("#y-", "") < +year) || null);
      }
    }
    const grid = h.nextElementSibling;
    const next = [...grid.children].find((c) => (c.querySelector(".dt")?.textContent || "").slice(0, 10) <= p.date) || null;
    grid.insertBefore(Object.assign(document.createElement("template"), { innerHTML: cardHTML(p) }).content.firstChild, next);
  }

  /* ---------------------------------------------------------------- post page */
  async function renderPost(root) {
    const id = new URLSearchParams(location.search).get("id") || "";
    const fail = (msg) => { root.innerHTML = `<p class="emc-empty">${msg} <a class="omni-link" href="/gallery/">Back to the gallery</a></p>`; };
    let posts;
    try { posts = await loadPosts(); } catch (e) { return fail("This post could not be loaded."); }
    const p = posts.find((x) => x.id === id);
    if (!p) return fail("This post was not found.");
    document.title = `${p.title} | KAIST EMC Lab`;
    const kicker = document.querySelector(".omni-kicker"), h1 = document.querySelector(".omni-intro h1"), crumbs = document.querySelector(".omni-crumbs");
    if (kicker) kicker.textContent = `Gallery · ${p.date}`;
    if (h1) h1.textContent = p.title;
    if (crumbs) crumbs.innerHTML = `<a href="/gallery/">Gallery</a> / ${esc(p.date)}`;
    const paras = (p.body || "").split(/\n+/).map((s) => s.trim()).filter(Boolean).map((s) => `<p>${esc(s)}</p>`).join("");
    const imgs = p.images.map((i) => `<a href="${view(i)}" target="_blank" rel="noopener">${imgTag(i, 1600, p.title)}</a>`).join("");
    root.innerHTML = `${paras}<div class="emc-post-imgs">${imgs}</div>`;
  }

  /* ---------------------------------------------------------------- write dialog */
  let token = null, email = "";
  const canWrite = () => !!(CFG.CLIENT_ID && CFG.ENDPOINT);

  async function api(payload) {
    // text/plain keeps this a "simple" request, which Apps Script web apps accept cross-site.
    const r = await fetch(CFG.ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...payload, idToken: token }), redirect: "follow" });
    let j;
    try { j = await r.json(); } catch (e) { throw new Error("서버 응답을 읽을 수 없습니다. 잠시 후 다시 시도해 주세요."); }
    if (!j.ok) { const err = new Error(j.error || "요청에 실패했습니다."); err.code = j.code; throw err; }
    return j;
  }

  function loadGsi() {
    return new Promise((res, rej) => {
      if (window.google?.accounts?.id) return res();
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true;
      s.onload = () => (window.google?.accounts?.id ? res() : rej(new Error("gsi")));
      s.onerror = () => rej(new Error("gsi"));
      document.head.appendChild(s);
    });
  }

  // Shrinks a photo in the browser and returns base64 JPEG. Re-encoding also drops
  // camera metadata such as GPS location.
  async function toJpeg(file) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) {
      bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("image")); i.src = URL.createObjectURL(file); });
    }
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
  }

  function openDialog() {
    const dlg = document.createElement("div");
    dlg.className = "emc-write"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-labelledby", "emc-write-title");
    dlg.innerHTML = `<div class="emc-write-card"><button type="button" class="emc-write-x" aria-label="닫기">×</button><h2 id="emc-write-title">갤러리 글쓰기</h2><div class="emc-write-body"></div></div>`;
    document.body.appendChild(dlg);
    const body = dlg.querySelector(".emc-write-body");
    let busy = false, files = [];
    const close = () => { if (busy && !confirm("올리는 중입니다. 정말 닫을까요?")) return; dlg.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (ev) => { if (ev.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    dlg.querySelector(".emc-write-x").addEventListener("click", close);

    function showLogin(msg) {
      token = null;
      body.innerHTML = `<p class="emc-write-note">연구실 Google 계정으로 로그인하면 글을 쓸 수 있습니다.</p>${msg ? `<p class="emc-write-err">${esc(msg)}</p>` : ""}<div class="emc-write-gbtn"></div>`;
      loadGsi().then(() => {
        google.accounts.id.initialize({ client_id: CFG.CLIENT_ID, auto_select: false, callback: async (resp) => {
          token = resp.credential;
          body.innerHTML = '<p class="emc-write-note">계정을 확인하는 중입니다…</p>';
          try { email = (await api({ action: "whoami" })).email; showForm(); }
          catch (e) { showLogin(e.message); }
        } });
        const slot = body.querySelector(".emc-write-gbtn");
        if (slot) google.accounts.id.renderButton(slot, { theme: "outline", size: "large", text: "signin_with", locale: "ko" });
      }).catch(() => { body.innerHTML = '<p class="emc-write-err">Google 로그인을 불러오지 못했습니다. 네트워크를 확인하고 다시 시도해 주세요.</p>'; });
    }

    function showForm() {
      const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      body.innerHTML = `<form class="emc-write-form" novalidate>
<p class="emc-write-who">${esc(email)} 계정으로 로그인됨</p>
<label>제목<input name="title" type="text" maxlength="200" required placeholder="예: 2026.12.08 OOO 석사과정 Defense"></label>
<label>날짜<input name="date" type="date" required value="${today}"></label>
<label><span>내용 <small>(선택)</small></span><textarea name="body" rows="5" maxlength="5000"></textarea></label>
<label><span>사진 <small>(1~${MAX_IMAGES}장, 첫 번째 사진이 대표 사진)</small></span><input name="files" type="file" accept="image/*" multiple></label>
<div class="emc-write-prev"></div>
<p class="emc-write-err" hidden></p>
<div class="emc-write-foot"><span class="emc-write-prog"></span><button type="button" class="emc-write-cancel">취소</button><button type="submit" class="emc-write-submit">올리기</button></div>
</form>`;
      const form = body.querySelector("form"), prev = form.querySelector(".emc-write-prev"), err = form.querySelector(".emc-write-err"), prog = form.querySelector(".emc-write-prog");
      const say = (m) => { err.textContent = m || ""; err.hidden = !m; };
      const draw = () => {
        prev.innerHTML = files.map((f, i) => `<span><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-i="${i}" aria-label="사진 ${i + 1} 빼기">×</button></span>`).join("");
      };
      form.files.addEventListener("change", () => {
        files = files.concat([...form.files.files].filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name)));
        if (files.length > MAX_IMAGES) { files = files.slice(0, MAX_IMAGES); say(`사진은 ${MAX_IMAGES}장까지 올릴 수 있습니다.`); } else say("");
        form.files.value = ""; draw();
      });
      prev.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b || busy) return; files.splice(+b.dataset.i, 1); draw(); });
      form.querySelector(".emc-write-cancel").addEventListener("click", close);
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        if (busy) return;
        const title = form.title.value.trim(), date = form.date.value, text = form.body.value.trim();
        if (!title) return say("제목을 입력해 주세요.");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return say("날짜를 선택해 주세요.");
        if (!files.length) return say("사진을 1장 이상 선택해 주세요.");
        busy = true; say(""); form.querySelectorAll("input,textarea,button").forEach((x) => (x.disabled = true));
        try {
          const ids = [];
          for (let i = 0; i < files.length; i++) {
            prog.textContent = `사진 올리는 중 ${i + 1}/${files.length}`;
            let data;
            try { data = await toJpeg(files[i]); } catch (e) { throw new Error(`${i + 1}번째 사진(${files[i].name})을 읽을 수 없습니다. JPG나 PNG로 바꿔서 다시 올려 주세요.`); }
            ids.push((await api({ action: "upload", data })).fileId);
          }
          prog.textContent = "글 저장 중…";
          const { post } = await api({ action: "create", title, date, body: text, images: ids });
          busy = false;
          if (document.querySelector(".emc-gal")) addCard(post);
          body.innerHTML = `<p class="emc-write-note">글을 올렸습니다.</p><div class="emc-write-foot"><a class="emc-write-submit" href="${postHref(post)}">올린 글 보기</a><button type="button" class="emc-write-cancel">닫기</button></div>`;
          body.querySelector(".emc-write-cancel").addEventListener("click", close);
        } catch (e) {
          busy = false; prog.textContent = "";
          if (e.code === "auth" || e.code === "forbidden") return showLogin(e.message);
          form.querySelectorAll("input,textarea,button").forEach((x) => (x.disabled = false));
          say(e.message || "올리지 못했습니다. 다시 시도해 주세요.");
        }
      });
      form.title.focus();
    }

    if (token) showForm(); else showLogin();
  }

  /* ---------------------------------------------------------------- start */
  window.addEventListener("DOMContentLoaded", async () => {
    const post = document.getElementById("emc-gal-post");
    if (post) return renderPost(post);
    const slot = document.getElementById("emc-gal-write");
    if (slot && canWrite()) {
      slot.innerHTML = '<button type="button" class="emc-write-open">글쓰기</button>';
      slot.firstChild.addEventListener("click", openDialog);
    }
    if (!document.querySelector(".emc-gal")) return;
    try { (await loadPosts()).slice().reverse().forEach(addCard); }
    catch (e) { console.warn("Gallery sheet not reachable; showing the built-in posts only.", e); }
  });
})();
