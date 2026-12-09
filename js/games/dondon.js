import { playGood, playTap, playTryAgain } from "../sound.js";

const STEPS = [
  { text: "💧 浅い水たまりだ！そのまま すすもう！", answer: "walk" },
  { text: "🌊 深い水たまりだ！ぴょんと ジャンプしよう！", answer: "jump" },
  { text: "💧 ちいさな 水たまり！歩いて わたれるよ！", answer: "walk" },
  { text: "🌊 ながれが 急な 水たまりだ！ジャンプ！", answer: "jump" },
  { text: "🌊 大きな 水たまりが あるよ！ジャンプしよう！", answer: "jump" },
  { text: "💧 もうすぐ ゴール！浅いところを すすもう！", answer: "walk" },
];
const TOTAL_DIST = 114;

export function startDondonGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="dd-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="dd-rem">${STEPS.length}</strong> か所</span>
      </div>
      <div class="progress-track">
        <div id="dd-bar" class="progress-fill" style="width:0%;background:#2563eb;"></div>
      </div>
      <div class="speech-box" id="dd-prompt" style="text-align:center;font-size:1.1rem;font-weight:700;">
        ${STEPS[0].text}
      </div>
      <div class="game-feedback" id="dd-fb">「🚶 すすむ」か「🦘 ジャンプ！」を えらぼう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--green btn--xl" data-dd="walk" style="min-height:78px;font-size:1.15rem;">
          🚶 すすむ
        </button>
        <button type="button" class="btn btn--primary btn--xl" data-dd="jump" style="min-height:78px;font-size:1.15rem;">
          🦘 ジャンプ！
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-dd]");
    if (!btn || done || nextTimer) return;
    playTap();
    const choice = btn.dataset.dd;
    const current = STEPS[idx];
    const fb = stage.querySelector("#dd-fb");
    const promptEl = stage.querySelector("#dd-prompt");

    if (choice === current.answer) {
      playGood();
      idx += 1;
      const dist = idx * 19;
      const distEl = stage.querySelector("#dd-dist");
      const remEl = stage.querySelector("#dd-rem");
      const bar = stage.querySelector("#dd-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, STEPS.length - idx));
      if (bar) bar.style.width = `${(idx / STEPS.length) * 100}%`;

      if (idx >= STEPS.length) {
        done = true;
        if (fb) fb.textContent = "やったー！ぬれずに 114m わたりきったよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "雨の 日の ドンドン坂 114mを 水たまりを よけて わたりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "ナイス！つぎの 水たまりも よく 見てね！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done && promptEl) promptEl.textContent = STEPS[idx].text;
        }, 420);
      }
    } else {
      playTryAgain();
      if (fb) {
        fb.textContent =
          current.answer === "jump"
            ? "ざぶーん！深い水たまりは「🦘 ジャンプ！」で こえよう！"
            : "浅いところだから「🚶 すすむ」で だいじょうぶだよ！";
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
