// CGC.creature — クリーチャーのモデル（ステータス・レベル・進化）
window.CGC = window.CGC || {};
CGC.creature = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data;
  let _idc = 0;
  function uid() { return "cr_" + Date.now().toString(36) + "_" + (_idc++).toString(36); }

  // 生成結果(spec/AI)から正規化したクリーチャーを作る
  function create(data) {
    const c = Object.assign({
      id: uid(),
      name: "Unknown",
      element: "Metal",
      element2: null,
      form: "Amorphous",
      type: "未分類",
      personality: "沈着",
      rarity: "Common",
      description: "",
      dexText: "",
      cry: "…",
      skills: [],
      base: { hp: 40, atk: 20, def: 18, spd: 18 },
      level: 1,
      xp: 0,
      stage: 1,
      evolveLevel: 12,
      evolveInto: null,
      evolveNote: "",
      spriteSeed: (Math.random() * 4294967296) >>> 0,
      bornAt: Date.now(),
      origin: "AI-GENERATED",
    }, data);
    c.hp = maxHp(c);
    return c;
  }

  function maxHp(c) { return Math.round((c.base.hp + (c.level - 1) * 6) * (1 + (c.stage - 1) * 0.25)); }
  function stat(c, key) { return Math.round((c.base[key] + (c.level - 1) * 2.2) * (1 + (c.stage - 1) * 0.25)); }
  function power(c) { return maxHp(c) + stat(c, "atk") + stat(c, "def") + stat(c, "spd"); }

  function xpToNext(level) { return Math.round(20 + level * level * 6); }

  // XP付与 → レベルアップ。イベント配列を返す（UI演出用）。
  function addXp(c, amount) {
    const events = [];
    c.xp += amount;
    let guard = 0;
    while (c.xp >= xpToNext(c.level) && guard++ < 100) {
      c.xp -= xpToNext(c.level);
      c.level += 1;
      events.push({ type: "levelup", level: c.level });
    }
    c.hp = maxHp(c);
    if (canEvolve(c)) events.push({ type: "canEvolve" });
    return events;
  }

  function canEvolve(c) { return c.stage < 3 && c.level >= c.evolveLevel; }

  // 進化：ステージ上昇＋名前に称号、evolveInto があれば名称変更
  function evolve(c) {
    if (!canEvolve(c)) return null;
    c.stage += 1;
    c.evolveLevel = c.evolveLevel + 12;
    if (c.evolveInto) { c.name = c.evolveInto; c.evolveInto = null; }
    else {
      const titles = ["・改", "・零式", "・覚醒", "・II", "・真"];
      c.name = c.name.replace(/(・改|・零式|・覚醒|・II|・真)$/, "") + U.pick(U.rng(c.spriteSeed + c.stage), titles);
    }
    // わずかに見た目を変える
    c.spriteSeed = (c.spriteSeed ^ (0x1000 * c.stage)) >>> 0;
    c.hp = maxHp(c);
    return { newName: c.name, stage: c.stage };
  }

  return { create, maxHp, stat, power, xpToNext, addXp, canEvolve, evolve, uid };
})();
