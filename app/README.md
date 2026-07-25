# CGC — プロトタイプ・ゲームアプリ

Creature Growth Control のコアループを一通り遊べる **仮組（プロトタイプ）** です。ビルド不要・依存ゼロの素のHTML/CSS/JS（Vanilla）で動きます。

## 遊び方（起動）

いちばん簡単なのは **ブラウザで直接開く** 方法です。

- **方法A（最速）**: `app/index.html` をブラウザにドラッグ＆ドロップ、またはダブルクリック。
- **方法B（1枚版）**: `app/dist/cgc.html` を開く（全部インライン化した自己完結ファイル）。
- **方法C（推奨・ローカルサーバ）**:
  ```bash
  cd app
  python3 -m http.server 8000
  # → ブラウザで http://localhost:8000/ を開く
  ```

セーブはブラウザの `localStorage` に保存されます（この端末内のみ）。

## コアループ

```
探索 → 戦闘 / Info Key採取 → 研究所でAI生成（世界に一体誕生）
   → 育成・進化 → 大会・ランキング → さらにレアなInfo Key
```

- **探索**：地域を調べてエネルギーを消費し、Info Key・データ・野生クリーチャーに遭遇。
- **研究所（AI生成）**：集めた Info Key と要望文からクリーチャーを生成。**本ゲーム最大の演出＝誕生の瞬間。**
- **育成**：訓練／データ供給でEXPを稼ぎ、Lv12で覚醒進化。
- **大会**：Lv帯の合ったAIトレーナーと自動対戦し、ランキングを上げる。
- **図鑑**：生み出したクリーチャーの記録（“埋める”のではなく“作る”図鑑）。

## AIエンジン（差し替え可能な設計）

生成は `CGC.ai.generateCreature(keys, hint, config)` の1点を入口に、プロバイダを差し替えられます。

| プロバイダ | 内容 | キー |
| --- | --- | --- |
| `mock`（既定） | オフラインの手続き型生成。seedで決定論的に「一体だけ」を生む。**無料・ネット不要** | 不要 |
| `gemini` | Gemini API 無料枠（`generativelanguage`）で本番生成。失敗時は自動で `mock` にフォールバック | 要（設定画面で入力） |

- 設定画面でプロバイダとAPIキー、モデル名を指定できます（キーは `localStorage` のみに保存、サーバー送信なし）。
- 将来 OpenAI / Claude などを足す場合も、`js/ai/` に `generate()` を実装して `js/ai/index.js` の分岐に追加するだけです。
- 注意：厳しい CSP のページ（例：一部の埋め込み環境）ではブラウザから外部APIを直接呼べないため、その場合は `mock` 動作になります。ローカル起動（方法A〜C）なら Gemini を直接呼べます。

## ディレクトリ構成

```
app/
├─ index.html          エントリ（依存順に <script> ロード）
├─ config.js           起動時の既定値（プロバイダ・スターターKey）
├─ css/style.css       UIテーマ
├─ js/
│  ├─ util.js          乱数(seed)・DOM・保存
│  ├─ data.js          属性・相性・Info Key・地域の定義
│  ├─ sprite.js        seedから左右対称のドット絵を手続き生成
│  ├─ creature.js      ステータス・レベル・進化モデル
│  ├─ ai/
│  │  ├─ prompt.js     Info Key→設計仕様／Geminiプロンプト
│  │  ├─ mock.js       オフライン生成（既定・フォールバック）
│  │  ├─ gemini.js     Gemini API 呼び出し
│  │  └─ index.js      プロバイダ差し替え層（唯一の入口）
│  ├─ state.js         セーブデータ（localStorage）
│  ├─ battle.js        ターン制バトル
│  ├─ explore.js       探索
│  ├─ tournament.js    大会・ランキング
│  ├─ ui.js            画面描画とルーティング
│  └─ main.js          起動とゲーム進行
├─ build.js            1枚HTMLへのインライン化ビルド
└─ dist/
   ├─ cgc.html         自己完結スタンドアロン（ダブルクリック起動）
   └─ cgc.embed.html   埋め込み用フラグメント
```

## ビルド（1枚HTML）

```bash
node app/build.js   # dist/cgc.html と dist/cgc.embed.html を再生成
```

## 既知の割り切り（プロトタイプ）

- オンライン対戦・サーバー同期は未実装（セーブはローカル）。大会はローカルのAIライバル。
- 見た目は AI画像生成ではなく seed 由来の procedural ドット絵（無料枠を考慮）。鳴き声・アニメは擬音／簡易演出。
- 敗北してもロストしません（育成前提のバランス）。

これらは第2章以降の設計で拡張していく前提の“仮組”です。
