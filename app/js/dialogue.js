// CGC.dialogue — DQ風メッセージウィンドウ（DOM・タイプライタ表示）
window.CGC = window.CGC || {};
CGC.dialogue = (function () {
  "use strict";
  const el = CGC.util.el;
  let root, box = null, st = null, timer = null;

  function init(uiRoot) { root = uiRoot; }
  function active() { return !!box; }

  // pages: string[] , opts:{ name, onDone }
  function open(pages, opts) {
    opts = opts || {};
    close(); // 既存があればpopしてから開き直す
    st = { pages: pages.slice(), idx: 0, ch: 0, typing: true, onDone: opts.onDone, name: opts.name };
    const name = st.name ? el("div", { class: "dq-name" }, st.name) : null;
    const text = el("div", { class: "dq-text" });
    const cursor = el("div", { class: "dq-cursor" }, "▼");
    box = el("div", { class: "dq-window dq-dialogue" }, [name, text, cursor]);
    box._text = text; box._cursor = cursor;
    root.appendChild(box);
    CGC.game.pushOverlay(api);
    renderPage();
  }

  function renderPage() {
    st.ch = 0; st.typing = true;
    box._cursor.style.visibility = "hidden";
    const full = st.pages[st.idx] || "";
    box._text.textContent = "";
    clearInterval(timer);
    timer = setInterval(() => {
      st.ch++;
      box._text.textContent = full.slice(0, st.ch);
      if (st.ch >= full.length) { finishType(); }
    }, 22);
  }
  function finishType() {
    clearInterval(timer); st.typing = false;
    box._text.textContent = st.pages[st.idx];
    box._cursor.style.visibility = "visible";
  }

  function advance() {
    if (!st) return;
    if (st.typing) { finishType(); return; }
    if (st.idx < st.pages.length - 1) { st.idx++; renderPage(); return; }
    const done = st.onDone; close();
    if (done) done();
  }

  function close(silent) {
    clearInterval(timer); timer = null;
    if (box) { box.remove(); box = null; if (!silent) CGC.game.popOverlay(api); }
    st = null;
  }

  function onEdge(a) {
    if (a === "confirm") advance();
    else if (a === "cancel") advance(); // メッセージはキャンセルでも送り
  }

  const api = { onEdge, close, active, _name: "dialogue" };
  return { init, open, active, close, api };
})();
