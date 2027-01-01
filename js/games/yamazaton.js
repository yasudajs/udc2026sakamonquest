import { playGood, playTap } from "../sound.js";

const TOTAL_GROUPS = 5;
const TOTAL_DIST = 57;

export function startYamazatonGame({ stage, finish }) {
  const levels = Array(TOTAL_GROUPS).fill(0);
  let bloomed = 0;
  let done = false;
  let finishTimer = null;

  function renderGrid() {
    const grid = stage.querySelector("#ym-grid");
    if (!grid) return;
    const colStarts = [2, 4, 1, 3, 5];
    grid.innerHTML = levels
      .map((lv, i) => {
        const icon = lv === 0 ? "🌳" : lv === 1 ? "💧" : "🌸";
        const text = lv === 0 ? "10本" : lv === 1 ? "水やりOK" : "10本満開！";
        const cls = lv === 2 ? "btn--green" : lv === 1 ? "btn--primary" : "btn--ghost";
        return `
          <button type="button" class="btn ${cls} btn--lg" data-grp="${i}" ${lv === 2 ? "disabled" : ""}
            style="grid-column:${colStarts[i]} / span 2;min-height:78px;flex-direction:column;gap:4px;">
            <span style="font-size:1.5rem;">${icon}</span>
            <span style="font-size:0.82rem;">${text}</span>
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>咲いた 桜: <strong id="ym-trees">0 / 50本</strong></span>
        <span>きょり <strong id="ym-dist">0 / ${TOTAL_DIST}m</strong></span>
      </div>
      <div class="progress-track">
        <div id="ym-bar" class="progress-fill" style="width:0%;background:#db2777;"></div>
      </div>
      <div class="game-feedback" id="ym-fb">「🌳 10本」を 2かいずつ タップして 50本の 桜を 咲かせよう！</div>
      <div id="ym-grid" style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;"></div>
    </div>
  `;

  renderGrid();

  function onStageClick(e) {
    const btn = e.target.closest("[data-grp]");
    if (!btn || btn.disabled || done) return;
    const idx = Number(btn.dataset.grp);
    if (levels[idx] >= 2) return;

    levels[idx] += 1;
    const fb = stage.querySelector("#ym-fb");

    if (levels[idx] === 2) {
      playGood();
      bloomed += 1;
      const dist = bloomed >= TOTAL_GROUPS ? TOTAL_DIST : Math.round((bloomed / TOTAL_GROUPS) * TOTAL_DIST);
      const treesEl = stage.querySelector("#ym-trees");
      const distEl = stage.querySelector("#ym-dist");
      const bar = stage.querySelector("#ym-bar");
      if (treesEl) treesEl.textContent = `${bloomed * 10} / 50本`;
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (bar) bar.style.width = `${(bloomed / TOTAL_GROUPS) * 100}%`;

      if (bloomed >= TOTAL_GROUPS) {
        done = true;
        renderGrid();
        if (fb) fb.textContent = "わあ、50本の 桜が 満開だね！やさしい 春が きたよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "山里の 永井坂で 50本の 桜を ぜんぶ 満開に 咲かせたよ！" }),
          700
        );
        return;
      }
      if (fb) fb.textContent = `満開！（${bloomed * 10} / 50本）`;
    } else {
      playTap();
      if (fb) fb.textContent = "お水を あげたよ！もうひとタップで 満開！";
    }

    renderGrid();
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
