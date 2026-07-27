// CGC bootstrap — canvas / タッチ操作の配線と起動
(function () {
  "use strict";
  function boot() {
    const canvas = document.getElementById("game");
    const ui = document.getElementById("ui");
    CGC.game.init(canvas, ui);
    wireControls();
    CGC.game.boot();
  }

  function wireControls() {
    // 方向パッド（押しっぱなしで移動）
    document.querySelectorAll("#dpad .pad[data-dir]").forEach((btn) => {
      const dir = btn.dataset.dir;
      const down = (e) => { e.preventDefault(); btn.classList.add("held"); CGC.input.setDir(dir, true); };
      const up = (e) => { if (e) e.preventDefault(); btn.classList.remove("held"); CGC.input.setDir(dir, false); };
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointerleave", up);
      btn.addEventListener("pointercancel", up);
    });
    // A/B/メニュー（エッジ）
    document.querySelectorAll("#btns .abtn[data-act]").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => { e.preventDefault(); btn.classList.add("held"); CGC.input.action(btn.dataset.act); });
      const rel = () => btn.classList.remove("held");
      btn.addEventListener("pointerup", rel);
      btn.addEventListener("pointerleave", rel);
      btn.addEventListener("pointercancel", rel);
    });
    // クリックでもメッセージ送り（任意）
    document.getElementById("ui").addEventListener("pointerdown", (e) => {
      const w = e.target.closest(".dq-dialogue");
      if (w) CGC.input.action("confirm");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
