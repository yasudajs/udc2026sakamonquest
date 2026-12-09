import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_ROUNDS = 6;
const TOTAL_DIST = 117;
const DIRS = ["left", "up", "right"];
const DIR_INFO = {
  left: { deg: -35, text: "↖ ひだりへ シャン！" },
  up: { deg: 0, text: "⬆ うえへ シャン！" },
  right: { deg: 35, text: "↗ みぎへ シャン！" },
};

export function startHeifurinGame({ stage, finish }) {
  let round = 0;
  let target = DIRS[Math.floor(Math.random() * DIRS.length)];
  let done = false;
  let nextTimer = null;

  function renderGoheiSvg(deg) {
    return `
      <svg viewBox="0 0 120 120" width="92" height="92" style="transform:rotate(${deg}deg);transition:transform 0.25s ease;" aria-hidden="true">
        <rect x="56" y="44" width="8" height="66" rx="4" fill="#b45309" stroke="#334155" stroke-width="2.5"/>
        <path d="M60 12 L84 26 L70 36 L86 50 L68 60 L60 46 L52 60 L34 50 L50 36 L36 26 Z"
          fill="#ffffff" stroke="#334155" stroke-width="3" stroke-linejoin="round"/>
      </svg>`;
  }

  function renderRound() {
    const dist = round === 0 ? 0 : Math.min(TOTAL_DIST, Math.round((round / TOTAL_ROUNDS) * TOTAL_DIST));
    const distEl = stage.querySelector("#hf-dist");
    const remEl = stage.querySelector("#hf-rem");
    const bar = stage.querySelector("#hf-bar");
    const goheiBox = stage.querySelector("#hf-gohei");
    const labelEl = stage.querySelector("#hf-label");

    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (remEl) remEl.textContent = String(Math.max(0, TOTAL_ROUNDS - round));
    if (bar) bar.style.width = `${(round / TOTAL_ROUNDS) * 100}%`;
    if (goheiBox) goheiBox.innerHTML = renderGoheiSvg(DIR_INFO[target].deg);
    if (labelEl) {
      labelEl.textContent =
        round < 3 ? DIR_INFO[target].text : "どっちに 振ったかな？";
    }
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="hf-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="hf-rem">${TOTAL_ROUNDS}</strong> かい</span>
      </div>
      <div class="progress-track">
        <div id="hf-bar" class="progress-fill" style="width:0%;background:#a16207;"></div>
      </div>
      <div style="background:#fefce8;border:2px solid #fde047;border-radius:16px;padding:10px;text-align:center;">
        <div id="hf-gohei" style="height:96px;display:flex;align-items:center;justify-content:center;"></div>
        <div id="hf-label" style="font-weight:800;font-size:1.1rem;color:#92400e;"></div>
      </div>
      <div class="game-feedback" id="hf-fb">御幣（ごへい）の むきに あわせて ボタンを タップ！</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <button type="button" class="btn btn--primary btn--lg" data-swing="left" style="min-height:74px;">
          ↖ ひだり
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-swing="up" style="min-height:74px;">
          ⬆ うえ
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-swing="right" style="min-height:74px;">
          ↗ みぎ
        </button>
      </div>
    </div>
  `;

  renderRound();

  function onStageClick(e) {
    const btn = e.target.closest("[data-swing]");
    if (!btn || done || nextTimer) return;
    playTap();
    const choice = btn.dataset.swing;
    const fb = stage.querySelector("#hf-fb");

    if (choice === target) {
      playGood();
      round += 1;
      if (round >= TOTAL_ROUNDS) {
        done = true;
        const distEl = stage.querySelector("#hf-dist");
        const remEl = stage.querySelector("#hf-rem");
        const bar = stage.querySelector("#hf-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (remEl) remEl.textContent = "0";
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "シャンシャン！息ぴったりで 117m すすんだよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "へいふりんと 息ぴったりに 6かい 御幣を 振って 117mを すすんだよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `シャンシャン！せいかい！（${round}/${TOTAL_ROUNDS}）`;
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (done) return;
          const others = DIRS.filter((d) => d !== target);
          target = others[Math.floor(Math.random() * others.length)];
          renderRound();
        }, 350);
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと！御幣の かたむきを よく 見てね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
