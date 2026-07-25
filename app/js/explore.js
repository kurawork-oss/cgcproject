// CGC.explore — 探索：エンカウント / Info Key 発見 / 資源入手
window.CGC = window.CGC || {};
CGC.explore = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data, S = CGC.state;
  const ENERGY_COST = 2;

  function randomKey(rand, region) {
    const tier = region.tier;
    // カテゴリ選択（起源は高tierのみ）
    const catItems = [
      { v: "element", w: 30 }, { v: "form", w: 22 }, { v: "temper", w: 18 }, { v: "ability", w: 20 },
    ];
    if (tier >= 2) catItems.push({ v: "origin", w: tier >= 3 ? 12 : 5 });
    const category = U.weighted(rand, catItems);

    let id;
    if (category === "element" && region.elements.length && U.chance(rand, 0.7)) {
      id = U.pick(rand, region.elements);
    } else {
      id = U.pick(rand, D.CATEGORIES[category].entries).id;
    }
    const rarity = U.weighted(rand, [
      { v: "Common", w: Math.max(10, 62 - tier * 12) },
      { v: "Rare", w: 26 + tier * 4 },
      { v: "Epic", w: 8 + tier * 5 },
      { v: "Legendary", w: tier >= 3 ? 6 : tier - 1 },
    ]);
    return { category, id, rarity };
  }

  function enemyLevel(region) {
    const active = S.active();
    const base = active ? active.level : 1;
    const jitter = region.tier + Math.floor(Math.random() * 3) - 1;
    return U.clamp(base + jitter - 1, 1, 60);
  }

  function buildEnemy(region) {
    const rand = U.rng((Math.random() * 1e9) | 0);
    const w = CGC.ai.mock.generateWild({
      rand, elements: region.elements, tier: region.tier, level: enemyLevel(region),
    });
    const c = CGC.creature.create(Object.assign({ level: w.level }, w.data));
    return c;
  }

  // 探索を1回実行。energy を消費して結果イベントを返す。
  function run(region) {
    const s = S.get();
    if (s.resources.energy < ENERGY_COST) {
      return { type: "tired", msg: "エネルギーが足りない。休息が必要だ。" };
    }
    S.addEnergy(-ENERGY_COST);
    s.stats.explores += 1;
    const rand = U.rng((Math.random() * 1e9) | 0);

    const roll = U.weighted(rand, [
      { v: "encounter", w: 42 },
      { v: "keys", w: 30 },
      { v: "resource", w: 16 },
      { v: "lore", w: 8 },
      { v: "nothing", w: 4 },
    ]);

    if (roll === "encounter") {
      return { type: "encounter", region, enemy: buildEnemy(region) };
    }
    if (roll === "keys") {
      const n = U.randint(rand, 1, region.tier + 1);
      const drops = [];
      for (let i = 0; i < n; i++) { const k = randomKey(rand, region); S.addKey(k, 1); drops.push(k); }
      const data = U.randint(rand, 3, 8) * region.tier;
      S.addData(data);
      S.save();
      return { type: "keys", drops, data, msg: `Info Key を ${n} 個回収した。データ +${data}` };
    }
    if (roll === "resource") {
      const energy = U.randint(rand, 3, 6);
      const data = U.randint(rand, 6, 14) * region.tier;
      S.addEnergy(energy); S.addData(data); S.save();
      return { type: "resource", energy, data, msg: `補給ポッドを発見！ エネルギー +${energy} / データ +${data}` };
    }
    if (roll === "lore") {
      const data = U.randint(rand, 5, 12);
      S.addData(data); S.save();
      const lore = U.pick(rand, [
        "崩壊前の研究ログを発見した。暴走の直前、全個体の制御信号が一斉に途絶していた。",
        "壁面に謎の紋章。あの組織の痕跡か。",
        "『CGCは対症療法にすぎない』——古い研究者の走り書きが残されていた。",
        "暴走個体の残骸から、見たことのない設計思想の断片を検出した。",
      ]);
      return { type: "lore", msg: lore, data };
    }
    S.save();
    return { type: "nothing", msg: "特に何も見つからなかった…" };
  }

  // 戦闘勝利などの報酬用: 地域からInfo Keyをn個ドロップして付与
  function dropKeys(region, n) {
    const rand = U.rng((Math.random() * 1e9) | 0);
    const drops = [];
    for (let i = 0; i < n; i++) { const k = randomKey(rand, region); S.addKey(k, 1); drops.push(k); }
    return drops;
  }

  return { run, buildEnemy, dropKeys, randomKey, ENERGY_COST };
})();
