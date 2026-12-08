import { MONSTERS, renderMonsterSvg } from "../monsters.js";
import { playClear, playEncounter } from "../sound.js";
import { startMarumaruGame } from "./marumaru.js";
import { startHoshiminGame } from "./hoshimin.js";
import { startGontabuntaGame } from "./gontabunta.js";
import { startRyuryuGame } from "./ryuryu.js";
import { startIdoidoGame } from "./idoido.js";
import { startShinobinGame } from "./shinobin.js";
import { startMakimonGame } from "./makimon.js";
import { startChachamaruGame } from "./chachamaru.js";
import { startChurippunGame } from "./churippun.js";
import { startPintokoGame } from "./pintoko.js";
import { startJanpunGame } from "./janpun.js";
import { startSasayanGame } from "./sasayan.js";
import { startKenchonGame } from "./kenchon.js";

const GAME_RUNNERS = {
  marumaru: {
    title: "まるまるを さがせ！",
    rule: "石だたみの マンホールの ふたから、すこし ようすが ちがう「まるまる」を 3かい 見つけよう！",
    start: startMarumaruGame,
  },
  hoshimin: {
    title: "あかりを ともそう",
    rule: "くらい 坂道で、あかりが 光る じゅんばんを おぼえて、おなじ じゅんばんで タップしよう（3かい 成功で クリア）！",
    start: startHoshiminGame,
  },
  gontabunta: {
    title: "なかなおり大作戦",
    rule: "けんか中の ごんたと ぶんたの おはなしを 聞いて、なかなおり できる ことばを 3つ えらぼう！",
    start: startGontabuntaGame,
  },
  ryuryu: {
    title: "たいけつ！タイミング勝負",
    rule: "「よーい…」の あと、光る 合図が 出たら すばやく タップ！3かい しょうぶで 合計タイムを きそうよ。",
    start: startRyuryuGame,
  },
  idoido: {
    title: "井戸の なぞなぞ",
    rule: "代官坂の ひみつに ついて、いどいどが 出す 3つの なぞなぞに こたえよう！まちがえても だいじょうぶ。",
    start: startIdoidoGame,
  },
  shinobin: {
    title: "こっそり しのび足！",
    rule: "ちょうちんが よそ見している あいだに「こっそり すすむ！」をタップ！10ぽ すすめば クリアだよ。",
    start: startShinobinGame,
  },
  makimon: {
    title: "坂道を きれいに しよう！",
    rule: "坂道に おちている 6しゅるいの なかから、おだいに でた 3しゅるいだけを ぜんぶ タップして かたづけよう！",
    start: startMakimonGame,
  },
  chachamaru: {
    title: "お茶屋の おもてなし！",
    rule: "おきゃくさんの ちゅうもんを よく 見て、お茶と おかしを 2つ えらんで おもてなし しよう！",
    start: startChachamaruGame,
  },
  churippun: {
    title: "オランダ 絵あわせ！",
    rule: "8まいの カードを めくって、おなじ 絵の ペアを 4くみ ぜんぶ 見つけよう！",
    start: startChurippunGame,
  },
  pintoko: {
    title: "ぴんとこ どっこいしょ！坂のぼり",
    rule: "652mの 長い 坂を「ぴんとこ！どっこいしょ！」ボタンの タップで 元気に のぼりきろう！",
    start: startPintokoGame,
  },
  janpun: {
    title: "ちこく回避！急坂ジャンプダッシュ",
    rule: "うごく ゲージが みどりの ゾーンに きた タイミングで「⛷️ 大ジャンプ！」をタップしよう！3かい 成功で 90mの 急坂を のぼりきるよ。",
    start: startJanpunGame,
  },
  sasayan: {
    title: "ひそひそ ささやき聞きとり！",
    rule: "ささやんが 1もじずつ ささやく ことばを よく 見て、あてはまる ことばを えらぼう（3もん 正解で クリア）！聞きのがしても もういちど 聞けるよ。",
    start: startSasayanGame,
  },
  kenchon: {
    title: "県庁坂 バス安全うんてん！",
    rule: "375mの バス通りを 安全に はしろう！信号や 標識を よく 見て、「🚌 すすむ」か「🛑 とまる」を 5かい 正しく えらべば ゴールだよ！",
    start: startKenchonGame,
  },
};

let activeCleanup = null;

export function cleanupActiveGame() {
  if (typeof activeCleanup === "function") {
    try {
      activeCleanup();
    } catch {
      // ignore cleanup error
    }
  }
  activeCleanup = null;
}

export function renderEncounterHtml(slope) {
  const monster = MONSTERS[slope.monster_id];
  playEncounter();
  return `
    <div class="modal-header">
      <h2 class="modal-title">✨ さかもんが あらわれた！</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="monster-stage" style="background:${monster.themeBg};">
      ${renderMonsterSvg(monster.id, monster.id === "gontabunta" ? "angry" : "default")}
      <div style="font-size:1.3rem;font-weight:800;color:${monster.themeColor};margin-top:6px;">
        ${monster.fullNameHtml}
      </div>
      <div style="font-size:0.88rem;color:#4b5563;">
        <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
      </div>
    </div>
    <div class="speech-box">${monster.intro}</div>
    <div class="stack-actions">
      <button type="button" class="btn btn--primary btn--xl" data-act="open-rule" data-arg="${slope.id}">
        さかもんと <ruby>遊<rt>あそ</rt></ruby>ぶ！
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        ちずに もどる
      </button>
    </div>
  `;
}

export function renderRuleHtml(slope) {
  const monster = MONSTERS[slope.monster_id];
  const game = GAME_RUNNERS[slope.monster_id];
  return `
    <div class="modal-header">
      <h2 class="modal-title">🎮 ${game.title}</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="monster-stage" style="background:${monster.themeBg};padding:12px;">
      <div style="width:96px;height:96px;margin:0 auto;">
        ${renderMonsterSvg(monster.id, "default")}
      </div>
    </div>
    <div class="speech-box">${game.rule}</div>
    <div class="stack-actions">
      <button type="button" class="btn btn--primary btn--xl" data-act="start-game" data-arg="${slope.id}">
        スタート！
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        ちずに もどる
      </button>
    </div>
  `;
}

export function mountMinigame({ container, slope, onComplete }) {
  cleanupActiveGame();
  try {
    const game = GAME_RUNNERS[slope.monster_id];
    if (!game) throw new Error(`未知のゲームです: ${slope.monster_id}`);

    container.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">🎮 ${game.title}</h2>
        <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
      </div>
      <div id="game-stage"></div>
    `;
    const stage = container.querySelector("#game-stage");
    const cleanup = game.start({
      stage,
      slope,
      finish: (extra = {}) => {
        cleanupActiveGame();
        playClear();
        onComplete(slope, extra);
      },
    });
    if (typeof cleanup === "function") {
      activeCleanup = cleanup;
    }
  } catch (err) {
    container.innerHTML = renderErrorHtml(
      `ゲームの じゅんび中に エラーが おきたよ。（${err?.message || "不明なエラー"}）`
    );
  }
}

export function renderResultHtml(slope, extra = {}) {
  const monster = MONSTERS[slope.monster_id];
  const msg =
    extra.won && monster.winText ? monster.winText : monster.clearText;

  return `
    <div class="modal-header">
      <h2 class="modal-title">🎉 クリア！</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="monster-stage" style="background:${monster.themeBg};">
      ${renderMonsterSvg(monster.id, "happy")}
      <div style="font-size:1.25rem;font-weight:800;color:${monster.themeColor};margin-top:6px;">
        ${monster.fullNameHtml} が なかまに なった！
      </div>
    </div>
    <div class="speech-box">
      ${msg}
      ${extra.summary ? `<div style="margin-top:8px;font-size:0.9rem;color:#4b5563;">${extra.summary}</div>` : ""}
    </div>
    <div class="stack-actions">
      <button type="button" class="btn btn--green btn--xl" data-act="open-card" data-arg="${slope.id}">
        📜 <ruby>坂<rt>さか</rt></ruby>の <ruby>物語<rt>ものがたり</rt></ruby>カードを よむ
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        ちずに もどる
      </button>
    </div>
  `;
}

export function renderStoryCardHtml(slope, mode = "kids") {
  const monster = MONSTERS[slope.monster_id];
  const isKids = mode === "kids";

  return `
    <div class="modal-header">
      <h2 class="modal-title">📜 <ruby>坂<rt>さか</rt></ruby>の <ruby>物語<rt>ものがたり</rt></ruby>カード</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>

    <div class="card-box">
      <div style="display:flex;align-items:center;gap:12px;">
        <div style="width:72px;height:72px;flex-shrink:0;">
          ${renderMonsterSvg(monster.id, "happy")}
        </div>
        <div>
          <h3 style="margin:0;font-size:1.25rem;">
            <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
          </h3>
          ${slope.aliases.length > 0 ? `<div style="font-size:0.84rem;color:#6b7280;">別名: ${slope.aliases.join("、")}</div>` : ""}
          <div style="font-size:0.84rem;color:#6b7280;">
            ${slope.place ? `${slope.place} / ` : ""}約${slope.length_m}m / ${slope.difficulty}
          </div>
        </div>
      </div>

      <div class="card-tabs">
        <button type="button" class="tab-btn ${isKids ? "tab-btn--active" : ""}"
          data-act="card-mode" data-arg="${slope.id}:kids">やさしい文</button>
        <button type="button" class="tab-btn ${!isKids ? "tab-btn--active" : ""}"
          data-act="card-mode" data-arg="${slope.id}:orig">大人の<ruby>原文<rt>げんぶん</rt></ruby></button>
      </div>

      <div class="story-panel">
        ${isKids ? (slope.story_kids || slope.story) : slope.story}
      </div>

      ${
        slope.origin
          ? `<div style="margin-top:10px;padding:10px 12px;background:#fef3c7;border-radius:12px;font-size:0.9rem;">
               <strong>名前の <ruby>由来<rt>ゆらい</rt></ruby>:</strong> ${slope.origin}
             </div>`
          : ""
      }
    </div>

    <div class="stack-actions">
      <button type="button" class="btn btn--primary btn--lg" data-act="open-rule" data-arg="${slope.id}">
        もういちど ミニゲームで <ruby>遊<rt>あそ</rt></ruby>ぶ
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="open-zukan">
        📖 <ruby>図鑑<rt>ずかん</rt></ruby>を みる
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        🗺️ ちずを みる
      </button>
    </div>
  `;
}

export function renderErrorHtml(message) {
  return `
    <div class="modal-header">
      <h2 class="modal-title">おっと！</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="speech-box">${message}</div>
    <button type="button" class="btn btn--primary btn--xl" data-act="close-modal">
      ちずに <ruby>戻<rt>もど</rt></ruby>る
    </button>
  `;
}
