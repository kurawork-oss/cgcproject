// CGC.ai.gemini — Gemini API 無料枠(generativelanguage) でクリーチャーを生成
// キーが設定されている時のみ使用。失敗時は呼び出し側で Mock にフォールバックする。
window.CGC = window.CGC || {}; CGC.ai = CGC.ai || {};
CGC.ai.gemini = (function () {
  "use strict";
  const P = CGC.ai.prompt;

  async function generate(spec, seedInput, config) {
    const apiKey = config && config.apiKey;
    if (!apiKey) throw new Error("no-api-key");
    const model = (config && config.model) || "gemini-1.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ parts: [{ text: P.buildGeminiPrompt(spec) }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 1.05, topP: 0.95, maxOutputTokens: 1024 },
    };

    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 20000);
    let res;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
    } finally { clearTimeout(to); }

    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new Error("gemini-http-" + res.status + " " + t.slice(0, 160));
    }
    const json = await res.json();
    const text = json &&
      json.candidates && json.candidates[0] &&
      json.candidates[0].content && json.candidates[0].content.parts &&
      json.candidates[0].content.parts[0] && json.candidates[0].content.parts[0].text;
    if (!text) throw new Error("gemini-empty");

    let data;
    try { data = JSON.parse(text); }
    catch (e) {
      const m = text.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("gemini-parse");
      data = JSON.parse(m[0]);
    }
    data.origin = "GEMINI:" + model;
    return data; // 正規化は CGC.ai.sanitize が行う
  }

  return { generate };
})();
