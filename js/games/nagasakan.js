import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_STEPS = 73;

export function startNagasakanGame({ stage, finish }) {
  let steps = 0;
  let nextFoot = "left";
  let done = false;
  let finishTimer = null;

  function renderButtons() {
    const leftBtn = stage.querySelector('[data-foot="left"]');
    const rightBtn = stage.querySelector('[data-foot="right"]');
    if (!leftBtn || !rightBtn) return;
    leftBtn.className = `btn ${nextFoot === "left" ? "btn--primary" : "btn--ghost"} btn--xl`;
    rightBtn.className = `btn ${nextFoot === "right" ? "btn--primary" : "btn--ghost"} btn--xl`;
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった 石だん: <strong id="ng-steps">0 / ${TOTAL_STEPS}段</strong></span>
        <span>あと <strong id="ng-rem">${TOTAL_STEPS}</strong> 段</span>
      </div>
      <div class="progress-track">
        <div id="ng-bar" class="progress-fill" style="width:0%;background:#b91c1c;"></div>
      </div>
      <div class="game-feedback" id="ng-fb">ひだり・みぎ を 交互に タップして かけあがろう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-foot="left" style="min-height:80px;font-size:1.2rem;">
          🦶 ひだり
        </button>
        <button type="button" class="btn btn--ghost btn--xl" data-foot="right" style="min-height:80px;font-size:1.2rem;">
          🦶 みぎ
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-foot]");
    if (!btn || done) return;
    const foot = btn.dataset.foot;
    const fb = stage.querySelector("#ng-fb");

    if (foot === nextFoot) {
      steps = Math.min(TOTAL_STEPS, steps + 5);
      nextFoot = nextFoot === "left" ? "right" : "left";
      renderButtons();

      const stepsEl = stage.querySelector("#ng-steps");
      const remEl = stage.querySelector("#ng-rem");
      const bar = stage.querySelector("#ng-bar");
      if (stepsEl) stepsEl.textContent = `${steps} / ${TOTAL_STEPS}段`;
      if (remEl) remEl.textContent = String(Math.max(0, TOTAL_STEPS - steps));
      if (bar) bar.style.width = `${(steps / TOTAL_STEPS) * 100}%`;

      if (steps >= TOTAL_STEPS) {
        done = true;
        playGood();
        if (fb) fb.textContent = "もってこーい！！73だん ぜんぶ のぼりきったぞ！";
        finishTimer = setTimeout(
          () => finish({ summary: "諏訪神社の 73だんの 石だんを 元気に かけあがったよ！" }),
          700
        );
      } else {
        if (steps % 25 === 0) {
          playGood();
          if (fb) fb.textContent = "もってこーい！その ちょうし！";
        } else {
          playTap();
          if (fb) fb.textContent = "ヨイヤー！どんどん のぼろう！";
        }
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと つまずいた！はんたいの 足を だそう！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
