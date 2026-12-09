import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_STEPS = 8;
const TOTAL_DIST = 80;

export function startKabezanGame({ stage, finish }) {
  let step = 0;
  let need = Math.random() < 0.5 ? "left" : "right";
  let done = false;
  let finishTimer = null;

  function renderButtons() {
    const lBtn = stage.querySelector('[data-rail="left"]');
    const rBtn = stage.querySelector('[data-rail="right"]');
    if (!lBtn || !rBtn) return;
    lBtn.className = `btn ${need === "left" ? "btn--primary" : "btn--ghost"} btn--xl`;
    rBtn.className = `btn ${need === "right" ? "btn--primary" : "btn--ghost"} btn--xl`;
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="kb-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="kb-rem">${TOTAL_STEPS}</strong> 歩</span>
      </div>
      <div class="progress-track">
        <div id="kb-bar" class="progress-fill" style="width:0%;background:#6d28d9;"></div>
      </div>
      <div class="game-feedback" id="kb-fb">オレンジ色に ひかる てすりを つかんで のぼろう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-rail="left" style="min-height:82px;font-size:1.1rem;">
          🤚 左のてすり
        </button>
        <button type="button" class="btn btn--ghost btn--xl" data-rail="right" style="min-height:82px;font-size:1.1rem;">
          🤚 右のてすり
        </button>
      </div>
    </div>
  `;

  renderButtons();

  function onStageClick(e) {
    const btn = e.target.closest("[data-rail]");
    if (!btn || done) return;
    const chosen = btn.dataset.rail;
    const fb = stage.querySelector("#kb-fb");

    if (chosen === need) {
      step += 1;
      const dist = step * 10;
      const distEl = stage.querySelector("#kb-dist");
      const remEl = stage.querySelector("#kb-rem");
      const bar = stage.querySelector("#kb-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, TOTAL_STEPS - step));
      if (bar) bar.style.width = `${(step / TOTAL_STEPS) * 100}%`;

      if (step >= TOTAL_STEPS) {
        done = true;
        playGood();
        if (fb) fb.textContent = "ふぅーっ！安全に 80m のぼりきったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "てすりに しっかり つかまって、かたむき39.1度の ゆうれい坂 80mを のぼりきったよ！" }),
          700
        );
      } else {
        playTap();
        need = Math.random() < 0.5 ? "left" : "right";
        renderButtons();
        if (fb) fb.textContent = `しっかり つかまったよ！（${step}/${TOTAL_STEPS}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "オレンジ色に ひかっている ほうの てすりを タップしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
