import { playGood, playTap, playTryAgain } from "../sound.js";

const STAGES = [
  { count: 6, cols: 3 },
  { count: 8, cols: 4 },
];

export function startTamazononGame({ stage, finish }) {
  let stageIdx = 0;
  let nextNum = 1;
  let done = false;
  let finishTimer = null;

  function renderStage() {
    const cfg = STAGES[stageIdx];
    const nums = Array.from({ length: cfg.count }, (_, i) => i + 1).sort(
      () => Math.random() - 0.5
    );
    nextNum = 1;

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>ステージ: <strong>${stageIdx + 1} / ${STAGES.length}</strong></span>
          <span>つぎの 石: <strong id="tz-next">1</strong></span>
        </div>
        <div class="game-feedback" id="tz-fb">1から じゅんばんに 石だたみを タップして ならべよう！</div>
        <div id="tz-grid" style="display:grid;grid-template-columns:repeat(${cfg.cols},1fr);gap:10px;">
          ${nums
            .map(
              (n) => `
              <button type="button" class="btn btn--primary btn--lg" data-num="${n}"
                style="min-height:66px;font-size:1.3rem;">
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
    const btn = e.target.closest("[data-num]");
    if (!btn || btn.disabled || done) return;
    const val = Number(btn.dataset.num);
    const cfg = STAGES[stageIdx];
    const fb = stage.querySelector("#tz-fb");
    const nextEl = stage.querySelector("#tz-next");

    if (val === nextNum) {
      btn.disabled = true;
      btn.className = "btn btn--green btn--lg";
      btn.textContent = `✓ ${val}`;
      nextNum += 1;

      if (nextNum > cfg.count) {
        playGood();
        stageIdx += 1;
        if (stageIdx >= STAGES.length) {
          done = true;
          if (nextEl) nextEl.textContent = "完成！";
          if (fb) fb.textContent = "うつくしい 和の 石だたみが 完成したよ！";
          finishTimer = setTimeout(
            () => finish({ summary: "和の 風景が のこる 玉園町の 石だたみを きれいに 完成させたよ！" }),
            700
          );
        } else {
          if (fb) fb.textContent = "すごい！つぎは 8まいの 石だたみに ちょうせんだ！";
          finishTimer = setTimeout(() => {
            finishTimer = null;
            if (!done) renderStage();
          }, 650);
        }
      } else {
        playTap();
        if (nextEl) nextEl.textContent = String(nextNum);
        if (fb) fb.textContent = `いいね！つぎは「${nextNum}」だよ！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = `つぎは「${nextNum}」の 石を タップしよう！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
