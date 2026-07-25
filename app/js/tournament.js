// CGC.tournament — 大会とランキング（β版はローカルのAIライバルと対戦）
window.CGC = window.CGC || {};
CGC.tournament = (function () {
  "use strict";
  const U = CGC.util, S = CGC.state, CR = CGC.creature;

  const RIVAL_NAMES = ["カイン", "ミレイユ", "ドクター・ゾフ", "レン", "ヴィオラ", "統制官No.9"];

  function ensureLeaderboard() {
    const s = S.get();
    if (s.leaderboard) return s.leaderboard;
    const rand = U.rng(U.hash("cgc-rivals-" + s.createdAt));
    s.leaderboard = RIVAL_NAMES.map((name, i) => ({
      name, points: 120 + i * 90 + U.randint(rand, 0, 60), isRival: true,
    }));
    S.save();
    return s.leaderboard;
  }

  // 挑戦相手（プレイヤーのレベル帯に合わせたAIクリーチャー）を3体
  function opponents() {
    const active = S.active();
    const lvl = active ? active.level : 3;
    const tierFor = (i) => U.clamp(1 + Math.floor((lvl + i * 3) / 6), 1, 3);
    const rand = U.rng((Math.random() * 1e9) | 0);
    return [0, 1, 2].map((i) => {
      const w = CGC.ai.mock.generateWild({ rand, tier: tierFor(i), level: U.clamp(lvl + i * 2 - 1, 1, 60) });
      const c = CGC.creature.create(Object.assign({ level: w.level }, w.data));
      return { trainer: RIVAL_NAMES[(i * 2) % RIVAL_NAMES.length], creature: c, reward: 20 + i * 20 };
    });
  }

  // 1試合（自動戦闘）
  function fight(oppEntry) {
    const active = S.active();
    if (!active) return { error: "no-creature" };
    const res = CGC.battle.autoResolve(active, oppEntry.creature);
    let points = 0, xp = 0, data = 0;
    if (res.win) {
      points = oppEntry.reward;
      xp = Math.round(CR.power(oppEntry.creature) * 0.25 + oppEntry.creature.level * 4);
      data = oppEntry.reward;
      S.addRankPoints(points);
      S.addData(data);
      const evs = CR.addXp(active, xp);
      res.levelups = evs.filter((e) => e.type === "levelup").length;
      res.canEvolve = evs.some((e) => e.type === "canEvolve");
    } else {
      points = 6; // 参加ポイント
      S.addRankPoints(points);
    }
    updatePlayerOnBoard();
    S.save();
    return Object.assign(res, { points, xp, data });
  }

  function updatePlayerOnBoard() {
    const s = S.get();
    ensureLeaderboard();
    const me = s.leaderboard.find((e) => e.isPlayer);
    if (me) me.points = s.player.rankPoints;
    else s.leaderboard.push({ name: s.player.name + "（あなた）", points: s.player.rankPoints, isPlayer: true });
  }

  function board() {
    ensureLeaderboard();
    updatePlayerOnBoard();
    return S.get().leaderboard.slice().sort((a, b) => b.points - a.points);
  }

  return { opponents, fight, board, ensureLeaderboard };
})();
