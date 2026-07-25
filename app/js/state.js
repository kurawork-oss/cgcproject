// CGC.state — セーブデータと進行状態（β版は localStorage。サーバー同期は将来対応）
window.CGC = window.CGC || {};
CGC.state = (function () {
  "use strict";
  const U = CGC.util;
  const SAVE_KEY = "cgc.save.v1";

  const RANKS = [
    { min: 0, title: "見習い研究員" },
    { min: 60, title: "研究員" },
    { min: 180, title: "上級研究員" },
    { min: 400, title: "主任研究員" },
    { min: 800, title: "CGC主任トレーナー" },
    { min: 1500, title: "世界最高のCGCトレーナー" },
  ];
  function rankTitle(points) {
    let t = RANKS[0].title;
    for (const r of RANKS) if (points >= r.min) t = r.title;
    return t;
  }
  function nextRank(points) {
    for (const r of RANKS) if (points < r.min) return r;
    return null;
  }

  function defaults() {
    return {
      version: 1,
      player: { name: "研究員", rankPoints: 0 },
      resources: { energy: 20, energyMax: 24, data: 60 },
      keys: {}, // "category:id:rarity" -> count
      creatures: [],
      activeId: null,
      leaderboard: null,
      settings: { provider: "mock", apiKey: "", model: "gemini-1.5-flash" },
      stats: { battlesWon: 0, explores: 0, generated: 0 },
      flags: { seededStart: false, firstGen: false },
      createdAt: Date.now(),
    };
  }

  let _state = null;
  function get() {
    if (_state) return _state;
    _state = U.storage.load(SAVE_KEY, null) || defaults();
    // 軽いマイグレーション
    const d = defaults();
    _state = Object.assign({}, d, _state);
    _state.resources = Object.assign({}, d.resources, _state.resources);
    _state.settings = Object.assign({}, d.settings, _state.settings);
    _state.stats = Object.assign({}, d.stats, _state.stats);
    _state.flags = Object.assign({}, d.flags, _state.flags);
    return _state;
  }
  function save() { U.storage.save(SAVE_KEY, get()); }
  function reset() { U.storage.del(SAVE_KEY); _state = defaults(); save(); return _state; }
  function hasSave() { return !!U.storage.load(SAVE_KEY, null); }

  // --- Info Key ---
  const keyId = (k) => `${k.category}:${k.id}:${k.rarity}`;
  function addKey(k, n) {
    const s = get(); const id = keyId(k);
    s.keys[id] = (s.keys[id] || 0) + (n || 1);
  }
  function listKeys() {
    const s = get();
    return Object.keys(s.keys).filter((id) => s.keys[id] > 0).map((id) => {
      const [category, kid, rarity] = id.split(":");
      return { category, id: kid, rarity, count: s.keys[id], key: id };
    });
  }
  function spendKeys(keys) {
    const s = get();
    keys.forEach((k) => {
      const id = keyId(k);
      if (s.keys[id]) { s.keys[id] -= 1; if (s.keys[id] <= 0) delete s.keys[id]; }
    });
  }
  function keyCount() {
    const s = get();
    return Object.values(s.keys).reduce((a, b) => a + b, 0);
  }

  // --- creatures ---
  function addCreature(c) { const s = get(); s.creatures.push(c); if (!s.activeId) s.activeId = c.id; }
  function active() { const s = get(); return s.creatures.find((c) => c.id === s.activeId) || s.creatures[0] || null; }
  function setActive(id) { get().activeId = id; }
  function getCreature(id) { return get().creatures.find((c) => c.id === id) || null; }

  // --- resources ---
  function addEnergy(n) { const s = get(); s.resources.energy = U.clamp(s.resources.energy + n, 0, 999); }
  function restEnergy() { const s = get(); s.resources.energy = s.resources.energyMax; }
  function addData(n) { const s = get(); s.resources.data = Math.max(0, s.resources.data + n); }
  function addRankPoints(n) { get().player.rankPoints += n; }

  return {
    get, save, reset, hasSave, defaults,
    RANKS, rankTitle, nextRank,
    keyId, addKey, listKeys, spendKeys, keyCount,
    addCreature, active, setActive, getCreature,
    addEnergy, restEnergy, addData, addRankPoints,
  };
})();
