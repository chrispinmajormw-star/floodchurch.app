// viewport-fit.js — keeps a full-screen chat page exactly the size of what the person can see.
//
// Why: on Android the on-screen keyboard can scroll the whole page up (hiding the top bar) or leave the page the wrong height
// after the keyboard closes (hiding the typing area) — until the app is closed and opened again. So instead of trusting the
// browser, we measure the visible area ourselves and re-measure whenever anything could have changed it.
export function keepChatInView(doc = document, win = window) {
  const root = doc.documentElement;
  const vv = win.visualViewport || null;
  let queued = false;

  function apply() {
    queued = false;
    const h = Math.round((vv && vv.height) || win.innerHeight || 0);
    const top = Math.max(0, Math.round((vv && vv.offsetTop) || 0));
    if (h > 0) {
      root.style.setProperty("--chat-h", `${h}px`);
      root.style.setProperty("--chat-top", `${top}px`);
    }
    // the page itself must never be scrolled: only the message list scrolls
    if (win.scrollX || win.scrollY) win.scrollTo(0, 0);
    const se = doc.scrollingElement;
    if (se && se.scrollTop) se.scrollTop = 0;
  }
  function sync() {
    if (queued) return;
    queued = true;
    (win.requestAnimationFrame || ((f) => setTimeout(f, 16)))(apply);
  }
  // the keyboard animates open and closed: measure again a few times while it settles
  function settle() {
    sync();
    [120, 320, 700].forEach((ms) => setTimeout(sync, ms));
  }

  if (vv) {
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
  }
  win.addEventListener("resize", sync);
  win.addEventListener("orientationchange", settle);
  win.addEventListener("scroll", sync, { passive: true });
  win.addEventListener("pageshow", settle);
  doc.addEventListener("visibilitychange", () => doc.visibilityState === "visible" && settle());
  doc.addEventListener("focusin", settle);
  doc.addEventListener("focusout", settle);
  apply();
  return { sync, settle };
}
