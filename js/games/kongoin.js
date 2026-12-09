import { playGood, playTap } from "../sound.js";

const TOTAL_STONES = 4;
const TAPS_PER_STONE = 3;
const TOTAL_DIST = 84;

export function startKongoinGame({ stage, finish }) {
  let stonesDone = 0;
  let taps = 0;
  let done = false;
  let nextTimer = null;

  function renderStone() {
    const stoneEl = stage.querySelector("#kg-stone");
    const stateEl = stage.querySelector("#kg-state");
    if (stoneEl) {
      stoneEl.textContent = taps >= TAPS_PER_STONE ? "💎" : taps >= 1 ? "🪨✨" : "🪨";
    }
    if (stateEl) {
      stateEl.textContent =
        taps >= TAPS_PER_STONE
          ? "ぴかぴか！！"
          : `みがき中: ${taps} / ${TAPS_PER_STONE}`;
    }
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>みがいた 道: <strong id="kg-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>風頭石 <strong id="kg-stones">0 / ${TOTAL_STONES}</strong></span>
      </div>
      <div class="progress-track">
        <div id="kg-bar" class="progress-fill" style="width:0%;background:#6d28d9;"></div>
      </div>
      <div style="background:#f5f3ff;border:2px solid #c4b5fd;border-radius:16px;padding:14px;text-align:center;">
        <div id="kg-stone" style="font-size:3rem;line-height:1.2;">🪨</div>
        <div id="kg-state" style="margin-top:6px;font-weight:800;color:#6d28d9;"></div>
      </div>
      <div class="game-feedback" id="kg-fb">「🧽 みがく！」を タップして 風頭石を ぴかぴかに しよう！</div>
      <button type="button" id="kg-polish-btn" class="btn btn--primary btn--xl" style="min-height:80px;font-size:1.25rem;">
        🧽 みがく！
      </button>
    </div>
  `;

  renderStone();

  function onStageClick(e) {
    if (!e.target.closest("#kg-polish-btn") || done || nextTimer) return;
    taps += 1;
    renderStone();
    const fb = stage.querySelector("#kg-fb");

    if (taps >= TAPS_PER_STONE) {
      playGood();
      stonesDone += 1;
      const dist = stonesDone * 21;
      const distEl = stage.querySelector("#kg-dist");
      const stonesEl = stage.querySelector("#kg-stones");
      const bar = stage.querySelector("#kg-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (stonesEl) stonesEl.textContent = `${stonesDone} / ${TOTAL_STONES}`;
      if (bar) bar.style.width = `${(stonesDone / TOTAL_STONES) * 100}%`;

      if (stonesDone >= TOTAL_STONES) {
        done = true;
        if (fb) fb.textContent = "おお、風頭石が 4つとも きらきら かがやいたぞ！";
        nextTimer = setTimeout(
          () => finish({ summary: "金剛院の坂 84mの 風頭石を 4つ ぜんぶ ぴかぴかに みがいたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `ぴかぴか！（${stonesDone}/${TOTAL_STONES}）つぎの 石も みがこう！`;
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (done) return;
          taps = 0;
          renderStone();
        }, 420);
      }
    } else {
      playTap();
      if (fb) fb.textContent = "キュッキュッ！もっと みがこう！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
