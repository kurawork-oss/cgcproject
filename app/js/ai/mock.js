// CGC.ai.MockProvider — オフラインの手続き型ジェネレータ（無料・キー不要）
// AIサービスが無くても遊べるフォールバック兼デフォルト。seed により決定論的に「一体だけ」を生む。
window.CGC = window.CGC || {}; CGC.ai = CGC.ai || {};
CGC.ai.mock = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data, P = CGC.ai.prompt;

  const NAME_PRE = {
    Fire: ["イグ", "ヴォル", "サラ", "エンバ"], Water: ["アク", "ネレ", "ティア", "マリ"],
    Wind: ["ゼフ", "アエロ", "シル", "ヴェント"], Earth: ["ゲオ", "テラ", "ドル", "グラ"],
    Thunder: ["ボルト", "ライ", "エレキ", "ザーク"], Ice: ["フリ", "グラシ", "クリオ", "セツ"],
    Light: ["ルミ", "ソル", "オーラ", "リュクス"], Dark: ["ノクト", "ヴェイル", "ネビュラ", "アビス"],
    Nature: ["フロラ", "ヴィリ", "モス", "ガイ"], Metal: ["フェロ", "クロム", "ギア", "アダ"],
    Toxic: ["トキシ", "ヴェノ", "ミアズ", "ペスト"], Psychic: ["サイ", "エスパ", "ネオ", "ムネモ"],
  };
  const NAME_SUF = {
    Beast: ["ガル", "ファング"], Avian: ["ウィング", "プルム"], Aquatic: ["フィン", "テイル"],
    Insectoid: ["マンディ", "カラス"], Reptile: ["スケイル", "ドン"], Draconic: ["ドラ", "ラゴン"],
    Humanoid: ["ノイド", "アルク"], Machine: ["ギア", "トロン"], Plant: ["ブルーム", "ルート"],
    Amorphous: ["ウーズ", "モルフ"], Spirit: ["レイス", "ソウル"], Crystal: ["クリスト", "シャード"],
  };

  const SKILL_VERB = {
    Fire: ["フレイム", "バーン", "インフェルノ"], Water: ["アクア", "トレント", "バブル"],
    Wind: ["ゲイル", "テンペスト", "スラッシュ"], Earth: ["クエイク", "ストーン", "グラビティ"],
    Thunder: ["スパーク", "ボルテージ", "サンダー"], Ice: ["フロスト", "ブリザード", "アイシクル"],
    Light: ["レイ", "フラッシュ", "ジャッジ"], Dark: ["シェイド", "ナイトメア", "ドレイン"],
    Nature: ["シード", "ブライア", "リーフ"], Metal: ["プレス", "ブレイド", "マグネ"],
    Toxic: ["ポイズン", "コロード", "ミアズマ"], Psychic: ["マインド", "サイキック", "ヘックス"],
  };
  const ABILITY_SKILL = {
    Regenerate: { name: "リジェネ", kind: "buff" }, Berserk: { name: "バーサク", kind: "buff" },
    Barrier: { name: "バリア", kind: "buff" }, Analyze: { name: "アナライズ", kind: "special" },
    Camouflage: { name: "カモフラ", kind: "buff" }, Overdrive: { name: "オーバードライブ", kind: "special" },
    Swarm: { name: "スウォーム", kind: "attack" }, Phase: { name: "フェイズ", kind: "special" },
    Venom: { name: "ヴェノムショット", kind: "attack" }, Charge: { name: "チャージ", kind: "buff" },
  };
  const CRY = { Fire: "ゴォォ！", Water: "シャァ…", Wind: "ヒュゥ！", Earth: "ドスン",
    Thunder: "バヂッ！", Ice: "キィン…", Light: "リィン", Dark: "……ゾ", Nature: "サワサワ",
    Metal: "ギギッ", Toxic: "シュゥゥ", Psychic: "…（頭に響く声）" };

  function generate(spec, seedInput) {
    const seed = U.hash((seedInput || "") + "|" + JSON.stringify(spec) + "|" + Math.floor(Date.now() / 1))
      ^ U.hash(spec.hint || "");
    const rand = U.rng(seed);

    const element = spec.elements[0] || U.pick(rand, D.ELEMENT_IDS);
    const element2 = spec.elements[1] || (U.chance(rand, 0.35) ? U.pick(rand, D.ELEMENT_IDS.filter((e) => e !== element)) : null);
    const form = spec.forms[0] || U.pick(rand, D.CATEGORIES.form.entries).id;
    const personalityId = spec.tempers[0] || U.pick(rand, D.CATEGORIES.temper.entries).id;
    const personality = D.labelOf("temper", personalityId);
    const rarity = spec.rarity || "Common";

    // 名前：属性接頭 + 形態接尾 + 要望ヒントのカタカナ語（あれば）
    let name = U.pick(rand, NAME_PRE[element] || ["ゼノ"]) + U.pick(rand, NAME_SUF[form] || ["モン"]);
    if (spec.hint) {
      // ヒントからカタカナの塊（固有名詞らしい断片）だけを借用し、途中切れを避ける
      const kata = (spec.hint.match(/[ァ-ヴー]{2,6}/g) || []).sort((a, b) => b.length - a.length)[0];
      if (kata && U.chance(rand, 0.7)) name = U.chance(rand, 0.5) ? kata + name : name + "・" + kata;
    }

    // ステータス配分
    const total = 150 + (spec.budget || 0);
    const wHp = 1 + rand(), wAtk = 1 + rand(), wDef = 1 + rand(), wSpd = 1 + rand();
    const ws = wHp + wAtk + wDef + wSpd;
    const base = {
      hp: U.clamp(Math.round((total * wHp / ws) * 0.9), 30, 120),
      atk: U.clamp(Math.round(total * wAtk / ws), 12, 90),
      def: U.clamp(Math.round(total * wDef / ws), 10, 85),
      spd: U.clamp(Math.round(total * wSpd / ws), 10, 90),
    };

    // スキル：属性技 + 能力技（あれば）+ もう1つ
    const skills = [];
    const mkAtk = (elm, bonus) => ({
      name: U.pick(rand, SKILL_VERB[elm] || ["ストライク"]) + (U.chance(rand, 0.4) ? "・改" : ""),
      element: elm, power: U.randint(rand, 45, 70) + (bonus || 0), kind: "attack",
    });
    skills.push(mkAtk(element, rarity === "Legendary" ? 15 : rarity === "Epic" ? 8 : 0));
    (spec.abilities || []).slice(0, 2).forEach((ab) => {
      const a = ABILITY_SKILL[ab];
      if (a) skills.push({ name: a.name, element: element2 || element, power: a.kind === "attack" ? U.randint(rand, 50, 75) : 0, kind: a.kind });
    });
    if (skills.length < 2) skills.push(mkAtk(element2 || element));
    if (element2 && skills.length < 4 && U.chance(rand, 0.7)) skills.push(mkAtk(element2));

    const typeLabel = D.ELEMENTS[element].jp + (element2 ? "/" + D.ELEMENTS[element2].jp : "") + "・" + D.labelOf("form", form) + "型";
    const originText = spec.origins.length ? `起源には「${D.labelOf("origin", spec.origins[0])}」の痕跡が刻まれている。` : "";
    const description = `${D.labelOf("temper", personalityId)}な気質を持つ${typeLabel}の人工生命体。` +
      `${D.ELEMENTS[element].jp}のエネルギーを核に設計された。${originText}`;
    const dexText = `${personality}。${spec.hint ? "設計者の願い「" + spec.hint + "」から生まれた、" : ""}世界にただ一体の個体。`;

    // 進化情報
    const evolveInto = U.chance(rand, 0.55) ? name + "・零式" : null;
    const evolveNote = "レベル12で覚醒進化する（研究を進めると条件が判明する）。";

    return {
      name, type: typeLabel, element, element2, form,
      personality, rarity, description, dexText, cry: CRY[element] || "…",
      base, skills,
      evolveLevel: 12, evolveInto, evolveNote,
      spriteSeed: (U.hash(name + element + form + seed) ^ seed) >>> 0,
      origin: "MOCK",
      _spec: spec,
    };
  }

  // 探索・大会用の野生個体（Info Key不要の簡易生成）
  function generateWild(opts) {
    opts = opts || {};
    const rand = opts.rand || U.rng((Math.random() * 1e9) | 0);
    const elements = opts.elements && opts.elements.length ? opts.elements : D.ELEMENT_IDS;
    const spec = {
      elements: [U.pick(rand, elements)],
      forms: [], tempers: [], abilities: [], origins: [],
      rarity: U.weighted(rand, [
        { v: "Common", w: 60 }, { v: "Rare", w: 28 }, { v: "Epic", w: 10 }, { v: "Legendary", w: 2 },
      ]),
      budget: (opts.tier || 1) * 12,
      hint: "", keyCount: 0,
    };
    const data = generate(spec, "wild-" + (rand() * 1e9 | 0));
    data.origin = "WILD";
    return { data, level: opts.level || 1 };
  }

  return { generate, generateWild };
})();
