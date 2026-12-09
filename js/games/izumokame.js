import { playGood, playTap } from "../sound.js";

const TOTAL_TILES = 6;
const TOTAL_DIST = 147;

export function startIzumokameGame({ stage, finish }) {
  const stamped = Array(TOTAL_TILES).fill(false);
  let count = 0;
  let done = false;
  let finishTimer = null;

  function renderGrid() {
    const grid = stage.querySelector("#ik-grid");
    if (!grid) return;
    grid.innerHTML = stamped
      .map((ok, i) => `
        <button type="button" class="btn ${ok ? "btn--green" : "btn--primary"} btn--lg"
          data-tile="${i}" ${ok ? "disabled" : ""} style="min-height:78px;flex-direction:column;gap:4px;">
          <span style="font-size:1.5rem;">${ok ? "🐢" : "🧊"}</span>
          <span style="font-size:0.85rem;">${ok ? "すべり止めOK!" : "つるつる"}</span>
        </button>`)
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>あんぜんな 道: <strong id="ik-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>ペッタン <strong id="ik-count">0 / ${TOTAL_TILES}</strong></span>
      </div>
      <div class="progress-track">
        <div id="ik-bar" class="progress-fill" style="width:0%;background:#059669;"></div>
      </div>
      <div class="game-feedback" id="ik-fb">「🧊 つるつる」を ぜんぶ タップして 🐢すべり止めを つけよう！</div>
      <div id="ik-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
    </div>
  `;

  renderGrid();

  function onStageClick(e) {
    const btn = e.target.closest("[data-tile]");
    if (!btn || btn.disabled || done) return;
    const idx = Number(btn.dataset.tile);
    if (stamped[idx]) return;

    stamped[idx] = true;
    count += 1;
    const fb = stage.querySelector("#ik-fb");
    const dist = count >= TOTAL_TILES ? TOTAL_DIST : Math.round((count / TOTAL_TILES) * TOTAL_DIST);
    const distEl = stage.querySelector("#ik-dist");
    const countEl = stage.querySelector("#ik-count");
    const bar = stage.querySelector("#ik-bar");
    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (countEl) countEl.textContent = `${count} / ${TOTAL_TILES}`;
    if (bar) bar.style.width = `${(count / TOTAL_TILES) * 100}%`;

    renderGrid();

    if (count >= TOTAL_TILES) {
      done = true;
      playGood();
      if (fb) fb.textContent = "ばっちり！これで 急な 坂も すべらずに 歩けるぞ！";
      finishTimer = setTimeout(
        () => finish({ summary: "出雲の 亀の子坂 147mに 6つの 亀の子すべり止めを つけたよ！" }),
        700
      );
    } else {
      playTap();
      if (fb) fb.textContent = `ペッタン！（${count}/${TOTAL_TILES}）つぎの 場所も つけよう！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
