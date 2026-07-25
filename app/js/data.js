// CGC.data — ゲーム定義データ（属性・Info Key・地域）
window.CGC = window.CGC || {};
CGC.data = (function () {
  "use strict";

  // 属性（Element）: 色は sprite / UI 共通で使用
  const ELEMENTS = {
    Fire:   { jp: "火",  color: "#ff5b4a" },
    Water:  { jp: "水",  color: "#3ea1ff" },
    Wind:   { jp: "風",  color: "#7ee6b0" },
    Earth:  { jp: "地",  color: "#c8924e" },
    Thunder:{ jp: "雷",  color: "#ffd23c" },
    Ice:    { jp: "氷",  color: "#86e5ff" },
    Light:  { jp: "光",  color: "#fff0a0" },
    Dark:   { jp: "闇",  color: "#9a7bd1" },
    Nature: { jp: "森",  color: "#5fbf6a" },
    Metal:  { jp: "鋼",  color: "#b8c0cc" },
    Toxic:  { jp: "毒",  color: "#c060d6" },
    Psychic:{ jp: "霊",  color: "#ff8fc7" },
  };
  const ELEMENT_IDS = Object.keys(ELEMENTS);

  // 相性: key が values に対して effective(強い=1.5)。逆方向は弱点(0.67)扱い。
  const STRONG = {
    Fire: ["Nature", "Ice", "Metal"],
    Water: ["Fire", "Earth"],
    Wind: ["Earth", "Toxic"],
    Earth: ["Thunder", "Metal", "Toxic"],
    Thunder: ["Water", "Wind"],
    Ice: ["Nature", "Wind"],
    Light: ["Dark", "Psychic"],
    Dark: ["Light", "Psychic"],
    Nature: ["Water", "Earth"],
    Metal: ["Ice", "Psychic"],
    Toxic: ["Nature", "Water"],
    Psychic: ["Fire", "Toxic"],
  };
  function effectiveness(atkEl, defEl) {
    if (!atkEl || !defEl) return 1;
    if ((STRONG[atkEl] || []).includes(defEl)) return 1.5;
    if ((STRONG[defEl] || []).includes(atkEl)) return 0.67;
    return 1;
  }

  // Info Key: カテゴリごとの断片。生成の材料になる。
  const RARITY = {
    Common:    { jp: "コモン",     w: 60, budget: 0,  color: "#9aa4b2" },
    Rare:      { jp: "レア",       w: 26, budget: 12, color: "#3ea1ff" },
    Epic:      { jp: "エピック",   w: 11, budget: 26, color: "#c060d6" },
    Legendary: { jp: "レジェンド", w: 3,  budget: 44, color: "#ffb020" },
  };

  // カテゴリ: element(属性) / form(形態) / temper(気質) / ability(能力) / origin(起源・レア)
  const CATEGORIES = {
    element: { jp: "属性", entries: ELEMENT_IDS.map((id) => ({ id, jp: ELEMENTS[id].jp })) },
    form: {
      jp: "形態",
      entries: [
        { id: "Beast", jp: "獣" }, { id: "Avian", jp: "鳥" }, { id: "Aquatic", jp: "水棲" },
        { id: "Insectoid", jp: "蟲" }, { id: "Reptile", jp: "爬虫" }, { id: "Draconic", jp: "竜" },
        { id: "Humanoid", jp: "人型" }, { id: "Machine", jp: "機械" }, { id: "Plant", jp: "植物" },
        { id: "Amorphous", jp: "不定形" }, { id: "Spirit", jp: "霊体" }, { id: "Crystal", jp: "結晶" },
      ],
    },
    temper: {
      jp: "気質",
      entries: [
        { id: "Brave", jp: "勇猛" }, { id: "Calm", jp: "沈着" }, { id: "Cunning", jp: "狡猾" },
        { id: "Loyal", jp: "忠実" }, { id: "Wild", jp: "野生" }, { id: "Curious", jp: "好奇" },
        { id: "Stoic", jp: "無感情" }, { id: "Playful", jp: "陽気" }, { id: "Fierce", jp: "獰猛" },
      ],
    },
    ability: {
      jp: "能力",
      entries: [
        { id: "Regenerate", jp: "再生" }, { id: "Berserk", jp: "狂化" }, { id: "Barrier", jp: "障壁" },
        { id: "Analyze", jp: "解析" }, { id: "Camouflage", jp: "擬態" }, { id: "Overdrive", jp: "過負荷" },
        { id: "Swarm", jp: "群体" }, { id: "Phase", jp: "位相" }, { id: "Venom", jp: "猛毒" },
        { id: "Charge", jp: "蓄電" },
      ],
    },
    origin: {
      jp: "起源",
      entries: [
        { id: "RuinsData", jp: "遺跡データ" }, { id: "AbyssSignal", jp: "深淵信号" },
        { id: "LostCode", jp: "失われた設計図" }, { id: "MeteorShard", jp: "隕石片" },
        { id: "DreamEcho", jp: "夢の残響" },
      ],
    },
  };
  const CATEGORY_IDS = Object.keys(CATEGORIES);

  function labelOf(category, id) {
    const c = CATEGORIES[category];
    if (!c) return id;
    const e = c.entries.find((x) => x.id === id);
    return e ? e.jp : id;
  }

  // 探索地域
  const REGIONS = [
    { id: "ruins",  name: "旧市街の廃墟",   desc: "崩壊した文明の跡。低レベルのクリーチャーとコモンな断片。", tier: 1, elements: ["Earth", "Dark", "Metal"] },
    { id: "forest", name: "再生した大森林", desc: "自然が飲み込んだ研究都市。森・水・虫の断片。",             tier: 1, elements: ["Nature", "Water", "Wind"] },
    { id: "reactor",name: "凍結原子炉",     desc: "氷と雷が渦巻く旧発電施設。危険だが希少な断片。",           tier: 2, elements: ["Ice", "Thunder", "Metal"] },
    { id: "crater", name: "隕石クレーター", desc: "暴走の起点とされる地。強力な個体と起源の断片。",           tier: 3, elements: ["Fire", "Psychic", "Toxic"] },
    { id: "spire",  name: "光の尖塔",       desc: "謎の組織が守る封鎖区画。レジェンド級の気配。",             tier: 3, elements: ["Light", "Dark", "Psychic"] },
  ];

  return {
    ELEMENTS, ELEMENT_IDS, STRONG, effectiveness,
    RARITY, CATEGORIES, CATEGORY_IDS, labelOf, REGIONS,
  };
})();
