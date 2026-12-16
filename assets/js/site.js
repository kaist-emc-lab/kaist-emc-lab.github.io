/* Click an e-mail address to copy it. */
(() => {
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-copy]");
    if (!b) return;
    const text = b.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      try { const t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); ok = document.execCommand("copy"); t.remove(); } catch (e2) {}
    }
    if (!ok) return;
    if (!b.dataset.label) b.dataset.label = b.textContent;
    b.textContent = "Copied!"; b.classList.add("is-copied");
    clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = b.dataset.label; b.classList.remove("is-copied"); }, 1400);
  });
})();

/* People page: the section menu slides in only after the visitor starts scrolling. */
(() => {
  const bar = document.getElementById("emc-ptabs");
  if (!bar) return;
  const header = document.querySelector("header");
  const size = () => document.documentElement.style.setProperty("--emc-header-h", (header ? header.offsetHeight : 0) + "px");
  size(); window.addEventListener("resize", size);
  const update = () => bar.classList.toggle("is-on", window.scrollY > 240);
  window.addEventListener("scroll", update, { passive: true });
  update();
})();
