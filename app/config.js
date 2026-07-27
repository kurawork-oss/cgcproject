// CGC.config — 起動時の既定値（AIプロバイダの初期選択など）
// 本番運用では environment 変数やビルド時に差し替え可能。APIキーはここに書かず、設定画面から入力する。
window.CGC = window.CGC || {};
CGC.config = {
  // 初期AIエンジン: "mock"(オフライン・無料) or "gemini"
  defaultProvider: "mock",
  defaultModel: "gemini-1.5-flash",
  // 新規プロジェクト時に配布するスターターInfo Key
  starterKeys: [
    { category: "element", id: "Fire", rarity: "Common" },
    { category: "element", id: "Water", rarity: "Common" },
    { category: "form", id: "Beast", rarity: "Common" },
    { category: "temper", id: "Brave", rarity: "Common" },
    { category: "ability", id: "Regenerate", rarity: "Rare" },
  ],
};
