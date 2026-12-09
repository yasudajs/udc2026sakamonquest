import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_ROUNDS = 5;
const TOTAL_DIST = 180;

export function startBilibirinGame({ stage, finish }) {
  let round = 0;
  let cells = [];
  let hitsInRound = 0;
  let done = false;
  let nextTimer = null;

  function setupRound() {
    const indices = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    const active = new Set([indices[0], indices[1]]);
    cells = Array.from({ length: 6 }, (_, i) => ({
      active: active.has(i),
      charged: false,
    }));
    hitsInRound = 0;
    renderRound();
  }

  function renderRound() {
    const dist = round * 36;
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>のぼった きょり: <strong id="bl-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>じゅうでん <strong>${round + 1} / ${TOTAL_ROUNDS}</strong></span>
        </div>
        <div class="progress-track">
          <div id="bl-bar" class="progress-fill" style="width:${(round / TOTAL_ROUNDS) * 100}%;background:#ca8a04;"></div>
        </div>
        <div class="game-feedback" id="bl-fb">光っている「⚡ 充電！」を 2つとも タップしよう！</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${cells
            .map((c, i) => {
              const cls = c.charged
                ? "btn--green"
                : c.active
                ? "btn--primary"
                : "btn--ghost";
              const label = c.charged
                ? "✅ OK!"
                : c.active
                ? "⚡ 充電！"
                : "🔌 まち";
              return `
                <button type="button" class="btn ${cls} btn--lg" data-sw="${i}" ${c.charged ? "disabled" : ""}
                  style="min-height:72px;font-size:1rem;">
                  ${label}
                </button>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  setupRound();

  function onStageClick(e) {
    const btn = e.target.closest("[data-sw]");
    if (!btn || btn.disabled || done || nextTimer) return;
    const idx = Number(btn.dataset.sw);
    const cell = cells[idx];
    const fb = stage.querySelector("#bl-fb");

    if (cell.active && !cell.charged) {
      cell.charged = true;
      hitsInRound += 1;
      btn.disabled = true;
      btn.className = "btn btn--green btn--lg";
      btn.textContent = "✅ OK!";

      if (hitsInRound >= 2) {
        playGood();
        round += 1;
        if (round >= TOTAL_ROUNDS) {
          done = true;
          const distEl = stage.querySelector("#bl-dist");
          const bar = stage.querySelector("#bl-bar");
          if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
          if (bar) bar.style.width = "100%";
          if (fb) fb.textContent = "フルチャージ！！勾配35％の 急坂を のぼりきったぜ！";
          nextTimer = setTimeout(
            () => finish({ summary: "でんきパワーを フルチャージして、勾配35％の 変電所の坂 180mを のぼりきったよ！" }),
            700
          );
        } else {
          if (fb) fb.textContent = `ビリビリ充電OK！（${round}/${TOTAL_ROUNDS}）つぎへ すすもう！`;
          nextTimer = setTimeout(() => {
            nextTimer = null;
            if (!done) setupRound();
          }, 450);
        }
      } else {
        playTap();
        if (fb) fb.textContent = "あと 1つ「⚡ 充電！」を タップしよう！";
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "そこは まだ おやすみ中！「⚡ 充電！」を タップしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
