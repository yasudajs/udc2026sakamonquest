import { playGood, playTap, playTryAgain } from "../sound.js";

const SEQ = ["brake", "gear", "gas"];
const TOTAL_ROUNDS = 4;
const TOTAL_TAPS = TOTAL_ROUNDS * SEQ.length;
const TOTAL_DIST = 288;

export function startKyoshunGame({ stage, finish }) {
  let taps = 0;
  let done = false;
  let finishTimer = null;

  function expected() {
    return SEQ[taps % SEQ.length];
  }

  function renderButtons() {
    const exp = expected();
    stage.querySelectorAll("[data-drv]").forEach((btn) => {
      btn.className = `btn ${btn.dataset.drv === exp ? "btn--primary" : "btn--ghost"} btn--lg`;
    });
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="ky-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>発進 <strong id="ky-round">0 / ${TOTAL_ROUNDS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="ky-bar" class="progress-fill" style="width:0%;background:#ca8a04;"></div>
      </div>
      <div class="game-feedback" id="ky-fb">「🛑 ブレーキ → ⚙️ ギア → 🚗 アクセル」の じゅんばんで タップ！</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <button type="button" class="btn btn--primary btn--lg" data-drv="brake" style="min-height:78px;">
          🛑 ブレーキ
        </button>
        <button type="button" class="btn btn--ghost btn--lg" data-drv="gear" style="min-height:78px;">
          ⚙️ ギア
        </button>
        <button type="button" class="btn btn--ghost btn--lg" data-drv="gas" style="min-height:78px;">
          🚗 アクセル
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-drv]");
    if (!btn || done) return;
    const act = btn.dataset.drv;
    const fb = stage.querySelector("#ky-fb");

    if (act === expected()) {
      taps += 1;
      const roundsDone = Math.floor(taps / SEQ.length);
      const dist = roundsDone * 72;
      const distEl = stage.querySelector("#ky-dist");
      const roundEl = stage.querySelector("#ky-round");
      const bar = stage.querySelector("#ky-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (roundEl) roundEl.textContent = `${roundsDone} / ${TOTAL_ROUNDS}`;
      if (bar) bar.style.width = `${(taps / TOTAL_TAPS) * 100}%`;

      if (taps >= TOTAL_TAPS) {
        done = true;
        playGood();
        if (fb) fb.textContent = "ごうかく！！バッチリ 坂道発進が できたね！";
        finishTimer = setTimeout(
          () => finish({ summary: "4かいの 坂道発進を ばっちり 決めて、288mの 自動車学校下の坂を クリアしたよ！" }),
          700
        );
      } else {
        if (taps % SEQ.length === 0) {
          playGood();
          if (fb) fb.textContent = `ナイス発進！（${roundsDone}/${TOTAL_ROUNDS}）つぎも いこう！`;
        } else {
          playTap();
          if (fb) fb.textContent = "よし！オレンジ色に ひかる ボタンを 押そう！";
        }
        renderButtons();
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "じゅんばんを よく 見てね！オレンジ色の ボタンだよ！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
