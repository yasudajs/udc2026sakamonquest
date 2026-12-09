import { playGood, playTap, playTryAgain } from "../sound.js";

const STEPS = [
  { text: "🚗 せまい カーブで むこうから 車が きたよ！", answer: "yield" },
  { text: "🛣️ まえは 広くて 安全だよ！", answer: "go" },
  { text: "🚶 おうだんほどうで 人が 待っているよ！", answer: "yield" },
  { text: "🚲 カーブの 先に 自転車が 見えるよ！", answer: "yield" },
  { text: "✨ もうすぐ ゴール！まえは 安全だよ！", answer: "go" },
];
const TOTAL_DIST = 303;

export function startYuzurinGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>はしった きょり: <strong id="yz-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="yz-rem">${STEPS.length}</strong> か所</span>
      </div>
      <div class="progress-track">
        <div id="yz-bar" class="progress-fill" style="width:0%;background:#0891b2;"></div>
      </div>
      <div class="speech-box" id="yz-prompt" style="text-align:center;font-size:1.08rem;font-weight:700;">
        ${STEPS[0].text}
      </div>
      <div class="game-feedback" id="yz-fb">「🤝 ゆずる」か「🚗 すすむ」を えらぼう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--green btn--xl" data-act-yz="yield" style="min-height:78px;font-size:1.15rem;">
          🤝 ゆずる
        </button>
        <button type="button" class="btn btn--primary btn--xl" data-act-yz="go" style="min-height:78px;font-size:1.15rem;">
          🚗 すすむ
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-act-yz]");
    if (!btn || done || nextTimer) return;
    playTap();
    const choice = btn.dataset.actYz;
    const current = STEPS[idx];
    const fb = stage.querySelector("#yz-fb");
    const promptEl = stage.querySelector("#yz-prompt");

    if (choice === current.answer) {
      playGood();
      idx += 1;
      const dist = idx >= STEPS.length ? TOTAL_DIST : Math.round((idx / STEPS.length) * TOTAL_DIST);
      const distEl = stage.querySelector("#yz-dist");
      const remEl = stage.querySelector("#yz-rem");
      const bar = stage.querySelector("#yz-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, STEPS.length - idx));
      if (bar) bar.style.width = `${(idx / STEPS.length) * 100}%`;

      if (idx >= STEPS.length) {
        done = true;
        if (fb) fb.textContent = "やさしい うんてんで 303m ゴールしたよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "ゆずりあいの 心で、303mの まるい坂を 安全に ドライブしたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "ナイスゆずりあい！つぎも よく 見てね！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done && promptEl) promptEl.textContent = STEPS[idx].text;
        }, 420);
      }
    } else {
      playTryAgain();
      if (fb) {
        fb.textContent =
          current.answer === "yield"
            ? "おさきに どうぞ！「🤝 ゆずる」で やさしく 待とう！"
            : "まえは 安全だよ！「🚗 すすむ」で 発車しよう！";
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
