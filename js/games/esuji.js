import { playGood, playTap, playTryAgain } from "../sound.js";

const LAYOUTS = [
  [3, 2, 1, 4, 5, 6],
  [1, 2, 3, 6, 5, 4],
];
const TOTAL_DIST = 126;

export function startEsujiGame({ stage, finish }) {
  let stageIdx = 0;
  let nextNum = 1;
  let done = false;
  let nextTimer = null;

  function renderStage() {
    const layout = LAYOUTS[stageIdx];
    const dist = stageIdx * 63;
    nextNum = 1;

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>はしった きょり: <strong id="es-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>ステージ <strong>${stageIdx + 1} / ${LAYOUTS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="es-bar" class="progress-fill" style="width:${(stageIdx / LAYOUTS.length) * 100}%;background:#059669;"></div>
        </div>
        <div class="game-feedback" id="es-fb">S字カーブを「1」から「6」まで じゅんばんに タップしよう！</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${layout
            .map(
              (n) => `
              <button type="button" class="btn btn--primary btn--lg" data-pt="${n}"
                style="min-height:68px;font-size:1.35rem;">
                ${n}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderStage();

  function onStageClick(e) {
    const btn = e.target.closest("[data-pt]");
    if (!btn || btn.disabled || done || nextTimer) return;
    const val = Number(btn.dataset.pt);
    const fb = stage.querySelector("#es-fb");

    if (val === nextNum) {
      btn.disabled = true;
      btn.className = "btn btn--green btn--lg";
      btn.textContent = `✓ ${val}`;
      nextNum += 1;

      if (nextNum > 6) {
        playGood();
        stageIdx += 1;
        if (stageIdx >= LAYOUTS.length) {
          done = true;
          const distEl = stage.querySelector("#es-dist");
          const bar = stage.querySelector("#es-bar");
          if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
          if (bar) bar.style.width = "100%";
          if (fb) fb.textContent = "なめらかな S字ドライブだったね！かっこいいよ！";
          nextTimer = setTimeout(
            () => finish({ summary: "くねくねした S字カーブ 126mを なめらかに 走りきったよ！" }),
            700
          );
        } else {
          if (fb) fb.textContent = "ナイスカーブ！つぎの S字カーブも はしろう！";
          nextTimer = setTimeout(() => {
            nextTimer = null;
            if (!done) renderStage();
          }, 550);
        }
      } else {
        playTap();
        if (fb) fb.textContent = `つぎは「${nextNum}」だよ！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = `いまは「${nextNum}」の カーブを タップしよう！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
