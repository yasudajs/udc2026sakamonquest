import { playGood, playTap, playTryAgain } from "../sound.js";

const STEPS = [
  { sign: "🟢 青信号だ！まえも 安全！", answer: "go" },
  { sign: "🔴 赤信号に かわったよ！", answer: "stop" },
  { sign: "🚶 おうだんほどうを 人が わたっているよ！", answer: "stop" },
  { sign: "🌊 海風が きもちいい！青信号で 安全だよ！", answer: "go" },
  { sign: "🚌 もうすぐ ゴール！青信号だ！", answer: "go" },
];

export function startKenchonGame({ stage, finish }) {
  let stepIdx = 0;
  let done = false;
  let nextTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>はしった きょり: <strong id="kc-dist">0 / 375m</strong></span>
        <span>あと <strong id="kc-rem">${STEPS.length}</strong> か所</span>
      </div>
      <div class="progress-track">
        <div id="kc-bar" class="progress-fill" style="width:0%;background:#0284c7;"></div>
      </div>
      <div class="speech-box" id="kc-sign" style="text-align:center;font-size:1.15rem;">
        ${STEPS[0].sign}
      </div>
      <div class="game-feedback" id="kc-fb">「🚌 すすむ」か「🛑 とまる」を えらぼう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button type="button" class="btn btn--green btn--xl" data-act-bus="go">
          🚌 すすむ
        </button>
        <button type="button" class="btn btn--primary btn--xl" data-act-bus="stop">
          🛑 とまる
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-act-bus]");
    if (!btn || done || nextTimer) return;
    playTap();

    const choice = btn.dataset.actBus;
    const current = STEPS[stepIdx];
    const fb = stage.querySelector("#kc-fb");
    const signEl = stage.querySelector("#kc-sign");
    const distEl = stage.querySelector("#kc-dist");
    const remEl = stage.querySelector("#kc-rem");
    const bar = stage.querySelector("#kc-bar");

    if (choice === current.answer) {
      playGood();
      stepIdx += 1;
      const dist = Math.min(375, stepIdx * 75);
      if (distEl) distEl.textContent = `${dist} / 375m`;
      if (remEl) remEl.textContent = String(Math.max(0, STEPS.length - stepIdx));
      if (bar) bar.style.width = `${(stepIdx / STEPS.length) * 100}%`;

      if (stepIdx >= STEPS.length) {
        done = true;
        if (fb) fb.textContent = "ゴール！375mの 県庁坂を 安全に はしりきったよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "375mの 県庁坂バス通りを 安全うんてんで ゴールしたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "ナイスはん断！つぎの 信号も よく 見てね！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done && signEl) {
            signEl.textContent = STEPS[stepIdx].sign;
          }
        }, 450);
      }
    } else {
      playTryAgain();
      if (fb) {
        fb.textContent =
          current.answer === "stop"
            ? "あぶない！ここは「🛑 とまる」だよ。もういちど！"
            : "まえは 安全だよ！「🚌 すすむ」で 発車しよう！";
      }
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
