// CGC.entities — 主人公モデルと成長（EXP/レベル/呪文習得）
window.CGC = window.CGC || {};
CGC.entities = (function () {
  "use strict";
  const U = CGC.util, CR = CGC.creature;

  // レベルで覚える呪文
  const LEARN = { 3: "hoimi", 5: "mera", 8: "behoimi" };

  function createHero(name) {
    return {
      name: name || "レン", level: 1, exp: 0,
      maxhp: 30, hp: 30, maxmp: 8, mp: 8,
      atk: 12, def: 8, agi: 10, gold: 30,
      skills: ["spark"], items: { herb: 3 },
    };
  }

  function expToNext(level) { return Math.round(level * level * 7 + level * 9 + 6); }

  function addExp(hero, amount) {
    const events = [];
    hero.exp += amount;
    let guard = 0;
    while (hero.exp >= expToNext(hero.level) && guard++ < 50) {
      hero.exp -= expToNext(hero.level);
      hero.level += 1;
      const dhp = 5 + Math.floor(Math.random() * 4);
      const dmp = 2 + Math.floor(Math.random() * 2);
      const datk = 2 + Math.floor(Math.random() * 2);
      const ddef = 1 + Math.floor(Math.random() * 2);
      const dagi = 1 + Math.floor(Math.random() * 2);
      hero.maxhp += dhp; hero.hp += dhp;
      hero.maxmp += dmp; hero.mp += dmp;
      hero.atk += datk; hero.def += ddef; hero.agi += dagi;
      events.push({ type: "levelup", level: hero.level });
      const learn = LEARN[hero.level];
      if (learn && !hero.skills.includes(learn)) { hero.skills.push(learn); events.push({ type: "learn", skill: learn }); }
    }
    return events;
  }

  // 戦闘勝利: 主人公とパーティのクリーチャーへEXPを配分
  function gainExp(state, amount) {
    const events = [];
    addExp(state.hero, amount).forEach((e) => events.push(Object.assign({ who: state.hero.name }, e)));
    (state.party || []).forEach((c) => {
      const evs = CR.addXp(c, Math.round(amount * 0.9));
      evs.forEach((e) => { if (e.type === "levelup") events.push({ type: "clevelup", who: c.name, level: e.level }); if (e.type === "canEvolve") events.push({ type: "canEvolve", who: c.name, ref: c }); });
    });
    return events;
  }

  // 道具
  function addItem(hero, id, n) { hero.items[id] = (hero.items[id] || 0) + (n || 1); }
  function useItem(hero, id) { if (hero.items[id] > 0) { hero.items[id]--; if (hero.items[id] <= 0) delete hero.items[id]; return true; } return false; }

  function healFull(state) {
    state.hero.hp = state.hero.maxhp; state.hero.mp = state.hero.maxmp;
    (state.party || []).forEach((c) => { c.hp = CR.maxHp(c); });
  }
  function partyWiped(state) {
    return state.hero.hp <= 0; // 主人公が倒れたら全滅扱い（DQ準拠）
  }

  return { createHero, expToNext, addExp, gainExp, addItem, useItem, healFull, partyWiped, LEARN };
})();
