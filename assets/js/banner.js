/* Recruiting notice shown when the home page opens. "오늘 하루 보지 않기" hides it until tomorrow. */
(() => {
  const el = document.getElementById("emc-banner");
  if (!el) return;
  const KEY = "emc-banner-hide", today = new Date().toDateString();
  let hidden = false;
  try { hidden = localStorage.getItem(KEY) === today; } catch (e) {}
  if (hidden) return;
  el.hidden = false;
  const close = (remember) => { el.hidden = true; if (remember) { try { localStorage.setItem(KEY, today); } catch (e) {} } };
  el.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-close]");
    if (b) close(b.dataset.close === "today"); else if (ev.target === el) close(false);
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") close(false); });
})();
