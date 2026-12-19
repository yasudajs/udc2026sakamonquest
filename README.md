# さかもんクエスト 〜長崎の坂の大冒険〜

> **「歩いて、遊んで、知る。長崎の坂。」**

長崎の坂の上に住むかわいいモンスター「さかもん」と出会い、ミニゲームで仲良くなりながら、その坂の歴史や名前の由来が学べる位置情報対応 Web RPG（PWA）です。  
アーバンデータチャレンジ（UDC2026）応募作品として制作されています。

- **公開 URL（GitHub Pages）**: https://yasudajs.github.io/udc2026sakamonquest/

---

## 主な特徴

- **長崎の全77坂を完全収録**
  - 77本の坂すべてが地図上にルート（線）としてプロットされ、それぞれにオリジナルのインライン SVG モンスター「さかもん」と、1〜3分程度で遊べる固有のミニゲーム（全77種）が用意されています。
- **2つのプレイスタイル**
  - **冒険を始める（GPSモード）**: ブラウザの Geolocation API を使い、実際に街を歩いて坂（代表点から 50m 以内）に近づくと「さかもん」が出現します。
  - **おためしモード（GPSオフ）**: 自宅や教室からでも遊べるよう、画面上の RPG 十字キーや地図タップでの移動、または坂の詳細シートから直接「さかもん」に出会うことができます。
- **子ども向け・安全への配慮**
  - 漢字にはふりがな（ルビ）を付与し、物語カードは「小学生向けのやさしい文」と「歴史・由来などの原文」を切り替えて読めます。
  - 失敗してもペナルティはなく、何度でもやり直せます。初回起動時およびメニューから「あそびかたと安全」を確認できます。
- **図鑑機能とローカル保存**
  - クリアした坂の「物語カード」や仲良くなった「さかもん」のコレクション、全77坂の一覧（並べ替え対応）を図鑑で閲覧できます。
  - 進行状況はブラウザの `localStorage` にのみ保存され、会員登録・サーバー通信・位置情報の外部送信は一切行いません。
- **PWA 対応 ＆ サウンド**
  - `manifest.webmanifest` と Service Worker（Network-First キャッシュ）により、スマートフォンのホーム画面に追加してアプリのように利用できます。
  - Web Audio API による効果音を搭載し、画面上部からいつでもミュート切り替えが可能です。

---

## 技術構成

- **フロントエンド**: HTML5 / CSS3 / Vanilla JavaScript（ES Modules、ビルド不要）
- **地図表示**: [Leaflet](https://leafletjs.com/) 1.9.4 + [OpenStreetMap](https://www.openstreetmap.org/) タイル
- **ブラウザ API**: Geolocation API / Web Audio API / `localStorage` / Service Worker
- **データ・アイコン生成**: Node.js 標準モジュールのみで動作するスクリプト（外部 npm パッケージ依存なし）

---

## ディレクトリ構成

```text
.
├── index.html               # アプリ本体（タイトル画面・地図画面・モーダル枠）
├── manifest.webmanifest     # PWA マニフェスト
├── sw.js                    # Service Worker（アセットのプリキャッシュ / Network-First）
├── css/
│   └── style.css            # スタイルシート
├── data/
│   └── slopes.json          # 統合済みの全77坂データ
├── js/
│   ├── app.js               # アプリ全体の制御・画面遷移・イベント委譲
│   ├── map.js               # Leaflet 地図・GPS 監視・おためしモード移動
│   ├── monsters.js          # 全77体のさかもん定義・SVG 描画
│   ├── sound.js             # Web Audio API による効果音
│   ├── storage.js           # localStorage での進行状況保存
│   ├── zukan.js             # 図鑑画面の描画・タブ／並び替え
│   └── games/
│       ├── common.js        # 出会い・ルール・結果・物語カードの共通フレーム
│       └── *.js             # 各坂ごとのミニゲームモジュール（77本）
├── icons/                   # PWA 用アイコン（SVG / PNG）
├── scripts/
│   ├── build-data.mjs       # Excel・KML から data/slopes.json を生成
│   └── build-icons.mjs      # SVG 相当のアイコン PNG を生成
└── docs/
    ├── specification.md     # 企画書 兼 制作仕様書
    ├── nagasaki_saka_data.xlsx  # 長崎の坂 元データ
    └── reference_url.txt    # Google マイマップ参照 URL
```

---

## ローカルでの起動・開発

ES Modules および Service Worker を使用しているため、`file://` ではなく HTTP サーバー経由で開いてください。

```bash
# 例: Python を使用する場合
python -m http.server 8000

# 例: Node.js (serve) を使用する場合
npx serve .
```

起動後、ブラウザで `http://localhost:8000`（または表示された URL）にアクセスします。

### データ・アイコンの再生成

Node.js（ESM 対応バージョン）があれば、追加パッケージのインストールなしでスクリプトを実行できます。

```bash
# Excel と Google マイマップ KML から data/slopes.json を再生成
node scripts/build-data.mjs

# icons/ 配下の PNG アイコンを再生成
node scripts/build-icons.mjs
```

---

## 安全についてのおやくそく

実際に歩いて遊ぶ際は、以下のルールを守ってお楽しみください。

1. **歩きスマホをしない**: モンスターに出会ったら、安全な場所で立ち止まって遊びましょう。
2. **車や自転車に気をつける**: 坂道や見通しの悪い場所では走らず、周囲をよく確認しましょう。
3. **大人と一緒に出かける／行き先を伝える**: 一人で遠くへ行かず、保護者と一緒に行くか、行く場所を伝えてから出かけましょう。
4. **暗くなったらおしまい**: 暗くなる前に冒険を切り上げましょう。

---

## データ出典・クレジット

- **坂データ**: Code for Nagasaki「長崎の坂」（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) / Excel データおよび Google マイマップをもとに加工して利用）
- **地図タイル**: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors（ODbL）
- **地図ライブラリ**: [Leaflet](https://leafletjs.com/)（BSD 2-Clause License）

---

## ライセンス

本リポジトリのソースコードは **MIT License** のもとで公開されています。詳細は [LICENCE.md](./LICENCE.md) をご覧ください。  
なお、使用している坂データおよびサードパーティ製ライブラリ・地図タイルについては、それぞれの提供元のライセンス・利用条件に従います。
