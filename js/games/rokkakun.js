import { playGood, playTryAgain } from "../sound.js";

const CURVES = [
  ["left"],
  ["right"],
  ["straight"],
  ["left", "right"],
  ["right", "straight"],
  ["right", "left"],
];

const LABELS = {
  left: "↰ ひだり",
  straight: "↑ まっすぐ",
  right: "↱ みぎ",
};

const TOTAL_DIST = 771;

export function startRokkakunGame({ stage, finish }) {
  let curveIdx = 0;
  let stepIdx = 0;
  let done = false;
  let finishTimer = null;

  function renderCurve() {
    const seq = CURVES[curveIdx];
    const dist = curveIdx === 0 ? 0 : Math.round((curveIdx / CURVES.length) * TOTAL_DIST);
    const distEl = stage.querySelector("#rk-dist");
    const curveEl = stage.querySelector("#rk-curve");
    const bar = stage.querySelector("#rk-bar");
    const chips = stage.querySelector("#rk-chips");

    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (curveEl) curveEl.textContent = `${curveIdx + 1} / ${CURVES.length}`;
    if (bar) bar.style.width = `${(curveIdx / CURVES.length) * 100}%`;
    if (chips) {
      chips.innerHTML = seq
        .map((dir, i) => {
          const isCurrent = i === stepIdx;
          const isCleared = i < stepIdx;
          const bg = isCleared ? "#dcfce7" : isCurrent ? "#fef08a" : "#f1f5f9";
          const border = isCleared ? "#16a34a" : isCurrent ? "#eab308" : "#cbd5e1";
          return `<span style="padding:8px 14px;border-radius:12px;font-weight:800;font-size:1.1rem;background:${bg};border:2px solid ${border};">${LABELS[dir]}</span>`;
        })
        .join(`<span style="font-weight:800;color:#64748b;">→</span>`);
    }
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="rk-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>カーブ <strong id="rk-curve">1 / ${CURVES.length}</strong></span>
      </div>
      <div class="progress-track">
        <div id="rk-bar" class="progress-fill" style="width:0%;background:#0e7490;"></div>
      </div>
      <div id="rk-chips" style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;flex-wrap:wrap;"></div>
      <div class="game-feedback" id="rk-fb">おだいの むきに あわせて ボタンを タップしよう！</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <button type="button" class="btn btn--primary btn--lg" data-steer="left" style="min-height:74px;">
          ⬅️ ひだり
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-steer="straight" style="min-height:74px;">
          ⬆️ まっすぐ
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-steer="right" style="min-height:74px;">
          ➡️ みぎ
        </button>
      </div>
    </div>
  `;

  renderCurve();

  function onStageClick(e) {
    const btn = e.target.closest("[data-steer]");
    if (!btn || done) return;
    const choice = btn.dataset.steer;
    const seq = CURVES[curveIdx];
    const fb = stage.querySelector("#rk-fb");

    if (choice === seq[stepIdx]) {
      playGood();
      stepIdx += 1;
      if (stepIdx >= seq.length) {
        curveIdx += 1;
        stepIdx = 0;
        if (curveIdx >= CURVES.length) {
          done = true;
          const distEl = stage.querySelector("#rk-dist");
          const bar = stage.querySelector("#rk-bar");
          if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
          if (bar) bar.style.width = "100%";
          if (fb) fb.textContent = "6つの カーブを かんぺきに まがりきったよ！";
          finishTimer = setTimeout(
            () => finish({ summary: "6つの くねくねカーブを まがりきって 771mを ゴールしたよ！" }),
            700
          );
          return;
        }
        if (fb) fb.textContent = `ナイスカーブ！（${curveIdx}/${CURVES.length}）つぎの カーブだ！`;
      } else {
        if (fb) fb.textContent = "よし！つづけて まがろう！";
      }
      renderCurve();
    } else {
      playTryAgain();
      if (fb) fb.textContent = `おっと！ここは「${LABELS[seq[stepIdx]]}」の ほうだよ！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
