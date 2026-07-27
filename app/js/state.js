// CGC.state — 冒険のセーブデータ（localStorage）
window.CGC = window.CGC || {};
CGC.state = (function () {
  "use strict";
  const U = CGC.util;
  const KEY = "cgc.adv.v1";

  function defaults() {
    return {
      version: 1,
      hero: CGC.entities.createHero("レン"),
      party: [], // AI生成の仲間クリーチャー（最大1体）
      map: "town", x: 10, y: 12, dir: "up",
      keys: {}, // Info Key（相棒生成の材料）
      flags: { intro: false, quest: false, companion: false, bossDefeated: false, chests: {} },
      settings: { provider: "mock", apiKey: "", model: "gemini-1.5-flash" },
      stats: { battles: 0, generated: 0 },
      createdAt: Date.now(),
    };
  }

  let _s = null;
  function get() {
    if (_s) return _s;
    _s = U.storage.load(KEY, null);
    if (!_s) { _s = defaults(); return _s; }
    const d = defaults();
    _s = Object.assign({}, d, _s);
    _s.flags = Object.assign({}, d.flags, _s.flags);
    _s.flags.chests = Object.assign({}, _s.flags.chests);
    _s.settings = Object.assign({}, d.settings, _s.settings);
    _s.stats = Object.assign({}, d.stats, _s.stats);
    return _s;
  }
  function save() { U.storage.save(KEY, get()); }
  function reset() { U.storage.del(KEY); _s = defaults(); return _s; }
  function hasSave() { return !!U.storage.load(KEY, null); }

  // Info Key
  const keyId = (k) => `${k.category}:${k.id}:${k.rarity}`;
  function addKey(k, n) { const s = get(); s.keys[keyId(k)] = (s.keys[keyId(k)] || 0) + (n || 1); }
  function listKeys() {
    const s = get();
    return Object.keys(s.keys).filter((id) => s.keys[id] > 0).map((id) => { const [category, kid, rarity] = id.split(":"); return { category, id: kid, rarity, count: s.keys[id], key: id }; });
  }
  function spendKeys(keys) { const s = get(); keys.forEach((k) => { const id = keyId(k); if (s.keys[id]) { s.keys[id]--; if (s.keys[id] <= 0) delete s.keys[id]; } }); }
  function keyCount() { const s = get(); return Object.values(s.keys).reduce((a, b) => a + b, 0); }

  return { get, save, reset, hasSave, defaults, keyId, addKey, listKeys, spendKeys, keyCount };
})();
