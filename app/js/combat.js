// CGC.combat — 戦闘の数値・呪文/道具テーブル・バトラー生成・ダメージ計算
window.CGC = window.CGC || {};
CGC.combat = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data, CR = CGC.creature;

  // 主人公の呪文（じゅもん）
  const SKILLS = {
    hoimi: { id: "hoimi", name: "ホイミ", mp: 3, kind: "heal", power: 34, target: "ally", desc: "味方1体のHPを回復" },
    spark: { id: "spark", name: "スパーク", mp: 2, kind: "attack", element: "Thunder", power: 20, target: "enemy", desc: "雷属性の攻撃呪文" },
    mera: { id: "mera", name: "メラ", mp: 3, kind: "attack", element: "Fire", power: 28, target: "enemy", desc: "火属性の攻撃呪文" },
    behoimi: { id: "behoimi", name: "ベホイミ", mp: 6, kind: "heal", power: 75, target: "ally", desc: "HPを大きく回復" },
  };
  // 道具（どうぐ）
  const ITEMS = {
    herb: { id: "herb", name: "やくそう", kind: "heal", power: 30, target: "ally", desc: "HPを30回復" },
    potion: { id: "potion", name: "回復ポッド", kind: "heal", power: 70, target: "ally", desc: "HPを70回復" },
    ether: { id: "ether", name: "まほうの水", kind: "mp", power: 12, target: "ally", desc: "MPを12回復" },
  };

  // 主人公→バトラー
  function heroBattler(hero) {
    return {
      kind: "hero", name: hero.name, ref: hero,
      hp: hero.hp, maxhp: hero.maxhp, mp: hero.mp, maxmp: hero.maxmp,
      atk: hero.atk, def: hero.def, agi: hero.agi, element: null,
      skills: (hero.skills || []).map((id) => SKILLS[id]).filter(Boolean),
      alive: hero.hp > 0, defending: false,
    };
  }
  // クリーチャー→バトラー（味方/敵共通）
  function creatureBattler(c, kind) {
    return {
      kind: kind || "ally", name: c.name, ref: c,
      hp: c.hp != null ? c.hp : CR.maxHp(c), maxhp: CR.maxHp(c), mp: 0, maxmp: 0,
      atk: CR.stat(c, "atk"), def: CR.stat(c, "def"), agi: CR.stat(c, "spd"),
      element: c.element,
      // クリーチャー技はMP不要。攻撃/特殊/補助。
      skills: (c.skills || []).map((s) => ({
        name: s.name, mp: 0, element: s.element,
        kind: s.kind === "buff" ? "buff" : (s.kind === "special" ? "attack" : s.kind),
        power: s.power, target: s.kind === "buff" ? "self" : "enemy", special: s.kind === "special",
      })),
      alive: (c.hp != null ? c.hp : 1) > 0, defending: false,
    };
  }

  function physical(att, def) {
    const base = att.atk * 0.62 - (def.def * (def.defending ? 0.5 : 0.28));
    const v = 0.85 + Math.random() * 0.2;
    return Math.max(1, Math.round(Math.max(att.atk * 0.18, base) * v));
  }
  function spell(att, def, sk) {
    const eff = D.effectiveness(sk.element, def.element);
    const stab = att.element && sk.element === att.element ? 1.15 : 1;
    const sp = sk.special ? 1.12 : 1;
    const base = sk.power + att.atk * 0.32 - (def.def * (def.defending ? 0.28 : 0.16));
    const v = 0.9 + Math.random() * 0.18;
    return { dmg: Math.max(1, Math.round(Math.max(sk.power * 0.4, base) * eff * stab * sp * v)), eff };
  }
  function tryFlee(party, enemies) {
    const pa = avg(party, "agi"), ea = avg(enemies, "agi");
    return Math.random() < U.clamp(0.45 + (pa - ea) / (ea + 1) * 0.4, 0.15, 0.92);
  }
  function avg(arr, k) { const a = arr.filter((x) => x.alive); return a.length ? a.reduce((s, x) => s + x[k], 0) / a.length : 0; }

  return { SKILLS, ITEMS, heroBattler, creatureBattler, physical, spell, tryFlee };
})();
