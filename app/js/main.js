// CGC.game / bootstrap — 起動とゲーム進行の入口
window.CGC = window.CGC || {};
CGC.game = (function () {
  "use strict";
  const S = CGC.state;

  // 新規プロジェクト：初期化してスターター配布
  function newProject() {
    const s = S.reset();
    const cfg = CGC.config || {};
    s.settings.provider = cfg.defaultProvider || "mock";
    s.settings.model = cfg.defaultModel || "gemini-1.5-flash";
    (cfg.starterKeys || []).forEach((k) => S.addKey(k, 1));
    s.resources.data = Math.max(s.resources.data, 60);
    s.resources.energy = s.resources.energyMax;
    s.flags.seededStart = true;
    S.save();
    return s;
  }

  function boot() {
    const root = document.getElementById("app");
    CGC.ui.init(root);
    const s = S.get();
    // セーブがあり、かつクリーチャーがいれば拠点へ。無ければタイトル。
    if (s.creatures.length > 0) CGC.ui.go("hub");
    else CGC.ui.go("title");
  }

  return { newProject, boot };
})();

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", CGC.game.boot);
else CGC.game.boot();
