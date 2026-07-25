// CGC.battle — ターン制バトルのロジック（UI非依存）
window.CGC = window.CGC || {};
CGC.battle = (function () {
  "use strict";
  const D = CGC.data, CR = CGC.creature;

  function side(creature) {
    return {
      ref: creature,
      name: creature.name,
      hp: CR.maxHp(creature),
      maxHp: CR.maxHp(creature),
      atkBuff: 1, defBuff: 1,
    };
  }

  function create(playerCreature, enemyCreature) {
    return {
      player: side(playerCreature),
      enemy: side(enemyCreature),
      turn: 1, over: false, winner: null,
    };
  }

  function damage(att, def, skill) {
    const a = CR.stat(att.ref, "atk") * att.atkBuff;
    const d = CR.stat(def.ref, "def") * def.defBuff;
    const eff = D.effectiveness(skill.element, def.ref.element);
    const stab = skill.element === att.ref.element ? 1.2 : 1;
    const variance = 0.85 + Math.random() * 0.15;
    let dmg = skill.power * 0.5 * (a / Math.max(1, d)) * eff * stab * variance;
    dmg = Math.max(1, Math.round(dmg + skill.power * 0.15));
    return { dmg, eff };
  }

  // buff技の効果を名前から解決
  function applyBuff(actor, skill) {
    const n = skill.name;
    if (/リジェネ|再生|ヒール/.test(n)) {
      const heal = Math.round(actor.maxHp * 0.28);
      actor.hp = Math.min(actor.maxHp, actor.hp + heal);
      return { text: `${actor.name} はHPを${heal}回復した！`, kind: "heal" };
    }
    if (/バリア|障壁|カモフラ|擬態/.test(n)) {
      actor.defBuff = Math.min(2.2, actor.defBuff + 0.4);
      return { text: `${actor.name} の防御が上がった！`, kind: "def" };
    }
    // それ以外は攻撃バフ
    actor.atkBuff = Math.min(2.4, actor.atkBuff + 0.4);
    return { text: `${actor.name} の攻撃が高まった！`, kind: "atk" };
  }

  // 1体の行動を解決 → イベント
  function act(actor, target, skill) {
    const events = [];
    if (skill.kind === "buff") {
      events.push({ msg: `${actor.name} の ${skill.name}！` });
      const r = applyBuff(actor, skill);
      events.push({ msg: r.text, fx: r.kind, side: actor });
      return events;
    }
    const bonus = skill.kind === "special" ? 1.15 : 1;
    const r = damage(actor, target, skill);
    const dmg = Math.round(r.dmg * bonus);
    target.hp = Math.max(0, target.hp - dmg);
    let tag = "";
    if (r.eff > 1) tag = "　効果はバツグンだ！";
    else if (r.eff < 1) tag = "　効果はいまひとつ…";
    events.push({ msg: `${actor.name} の ${skill.name}！ ${dmg} ダメージ${tag}`, dmg, side: target, fx: "hit" });
    return events;
  }

  // 敵AI: HP低下時に回復、基本は最も火力の出る攻撃
  function chooseEnemySkill(bt) {
    const skills = bt.enemy.ref.skills;
    const heals = skills.filter((s) => s.kind === "buff" && /リジェネ|再生|ヒール/.test(s.name));
    if (heals.length && bt.enemy.hp < bt.enemy.maxHp * 0.3 && Math.random() < 0.6) return heals[0];
    const atks = skills.filter((s) => s.kind !== "buff");
    const pool = atks.length ? atks : skills;
    // 相性の良い技を優先
    let best = pool[0], bestScore = -1;
    for (const s of pool) {
      const score = s.power * D.effectiveness(s.element, bt.player.ref.element) * (0.8 + Math.random() * 0.4);
      if (score > bestScore) { bestScore = score; best = s; }
    }
    return best;
  }

  function speedFirst(bt) {
    return CR.stat(bt.player.ref, "spd") >= CR.stat(bt.enemy.ref, "spd");
  }

  // プレイヤーがスキルを選んだ1ターンを解決（先手/後手を含む）
  function playerTurn(bt, skillIndex) {
    if (bt.over) return [];
    const pSkill = bt.player.ref.skills[skillIndex];
    const eSkill = chooseEnemySkill(bt);
    const events = [];
    const order = speedFirst(bt)
      ? [["player", pSkill], ["enemy", eSkill]]
      : [["enemy", eSkill], ["player", pSkill]];

    for (const [who, skill] of order) {
      if (bt.over) break;
      if (who === "player") events.push(...act(bt.player, bt.enemy, skill));
      else events.push(...act(bt.enemy, bt.player, skill));
      if (bt.enemy.hp <= 0) { bt.over = true; bt.winner = "player"; events.push({ msg: `${bt.enemy.name} をシャットダウンした！`, end: true }); }
      else if (bt.player.hp <= 0) { bt.over = true; bt.winner = "enemy"; events.push({ msg: `${bt.player.name} は活動を停止した…`, end: true }); }
    }
    bt.turn += 1;
    return events;
  }

  // 自動戦闘（大会用）: 決着まで回して勝敗を返す
  function autoResolve(playerCreature, enemyCreature, maxTurns) {
    const bt = create(playerCreature, enemyCreature);
    let guard = 0;
    while (!bt.over && guard++ < (maxTurns || 40)) {
      const atks = playerCreature.skills.map((s, i) => ({ s, i })).filter((x) => x.s.kind !== "buff");
      let idx = 0, best = -1;
      const pool = atks.length ? atks : playerCreature.skills.map((s, i) => ({ s, i }));
      for (const x of pool) {
        const sc = x.s.power * D.effectiveness(x.s.element, enemyCreature.element);
        if (sc > best) { best = sc; idx = x.i; }
      }
      playerTurn(bt, idx);
    }
    return { win: bt.winner === "player", turns: bt.turn, hpLeft: bt.player.hp, maxHp: bt.player.maxHp };
  }

  return { create, playerTurn, autoResolve, chooseEnemySkill };
})();
