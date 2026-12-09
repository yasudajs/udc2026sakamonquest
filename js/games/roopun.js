import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_TAPS = 12; // 6 steps * (rope + step)
const TOTAL_DIST = 90;

export function startRoopunGame({ stage, finish }) {
  let taps = 0;
  let done = false;
  let finishTimer = null;

  function expected() {
    return taps % 2 === 0 ? "rope" : "step";
  }

  function renderButtons() {
    const exp = expected();
    const ropeBtn = stage.querySelector('[data-ice="rope"]');
    const stepBtn = stage.querySelector('[data-ice="step"]');
    if (!ropeBtn || !stepBtn) return;
    ropeBtn.className = `btn ${exp === "rope" ? "btn--primary" : "btn--ghost"} btn--xl`;
    stepBtn.className = `btn ${exp === "step" ? "btn--green" : "btn--ghost"} btn--xl`;
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="rp-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="rp-rem">6</strong> 歩</span>
      </div>
      <div class="progress-track">
        <div id="rp-bar" class="progress-fill" style="width:0%;background:#0284c7;"></div>
      </div>
      <div class="game-feedback" id="rp-fb">「🪢 ロープをつかむ」→「🥾 いっぽのぼる」を 交互に タップ！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-ice="rope" style="min-height:82px;font-size:1.05rem;">
          🪢 ロープをつかむ
        </button>
        <button type="button" class="btn btn--ghost btn--xl" data-ice="step" style="min-height:82px;font-size:1.05rem;">
          🥾 いっぽのぼる
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-ice]");
    if (!btn || done) return;
    const act = btn.dataset.ice;
    const fb = stage.querySelector("#rp-fb");

    if (act === expected()) {
      taps += 1;
      const stepsDone = Math.floor(taps / 2);
      const dist = stepsDone * 15;
      const distEl = stage.querySelector("#rp-dist");
      const remEl = stage.querySelector("#rp-rem");
      const bar = stage.querySelector("#rp-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, 6 - stepsDone));
      if (bar) bar.style.width = `${(taps / TOTAL_TAPS) * 100}%`;

      if (taps >= TOTAL_TAPS) {
        done = true;
        playGood();
        if (fb) fb.textContent = "すべらずに 90m のぼりきったぞ！";
        finishTimer = setTimeout(
          () => finish({ summary: "ロープを しっかり つかんで、こおった 地獄坂 90mを すべらずに のぼりきったよ！" }),
          700
        );
      } else {
        if (taps % 2 === 0) {
          playGood();
          if (fb) fb.textContent = "よし！つぎも ロープを つかもう！";
        } else {
          playTap();
          if (fb) fb.textContent = "ロープOK！いま「🥾 いっぽのぼる」だ！";
        }
        renderButtons();
      }
    } else {
      playTryAgain();
      if (fb) {
        fb.textContent =
          expected() === "rope"
            ? "つるっと すべりそう！まず「🪢 ロープをつかむ」だよ！"
            : "ロープを つかんだから「🥾 いっぽのぼる」を押そう！";
      }
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
