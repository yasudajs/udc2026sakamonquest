import { playGood, playTap, playTryAgain } from "../sound.js";

const SEQ = ["left", "right", "breath"];
const TOTAL_TAPS = 12;
const TOTAL_DIST = 65;

export function startPurunGame({ stage, finish }) {
  let taps = 0;
  let done = false;
  let finishTimer = null;

  function expectedAction() {
    return SEQ[taps % SEQ.length];
  }

  function renderButtons() {
    const exp = expectedAction();
    stage.querySelectorAll("[data-swim]").forEach((btn) => {
      btn.className = `btn ${btn.dataset.swim === exp ? "btn--primary" : "btn--ghost"} btn--lg`;
    });
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>およいだ きょり: <strong id="pr-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="pr-rem">${TOTAL_TAPS}</strong> かい</span>
      </div>
      <div class="progress-track">
        <div id="pr-bar" class="progress-fill" style="width:0%;background:#0284c7;"></div>
      </div>
      <div class="game-feedback" id="pr-fb">「ひだり手 → みぎ手 → いきつぎ」の リズムで およごう！</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <button type="button" class="btn btn--primary btn--lg" data-swim="left" style="min-height:78px;">
          🏊 ひだり手
        </button>
        <button type="button" class="btn btn--ghost btn--lg" data-swim="right" style="min-height:78px;">
          🏊 みぎ手
        </button>
        <button type="button" class="btn btn--ghost btn--lg" data-swim="breath" style="min-height:78px;">
          😮‍💨 いきつぎ
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-swim]");
    if (!btn || done) return;
    const act = btn.dataset.swim;
    const fb = stage.querySelector("#pr-fb");

    if (act === expectedAction()) {
      taps += 1;
      const dist = taps >= TOTAL_TAPS ? TOTAL_DIST : Math.round((taps / TOTAL_TAPS) * TOTAL_DIST);
      const distEl = stage.querySelector("#pr-dist");
      const remEl = stage.querySelector("#pr-rem");
      const bar = stage.querySelector("#pr-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, TOTAL_TAPS - taps));
      if (bar) bar.style.width = `${(taps / TOTAL_TAPS) * 100}%`;

      if (taps >= TOTAL_TAPS) {
        done = true;
        playGood();
        if (fb) fb.textContent = "ゴール！65m スイスイ およぎきったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "ひだり手・みぎ手・いきつぎの リズムで 65mの プール坂を およぎきったよ！" }),
          700
        );
      } else {
        if (taps % 3 === 0) {
          playGood();
          if (fb) fb.textContent = "ぷはーっ！いい いきつぎだね！もうひとおよぎ！";
        } else {
          playTap();
          if (fb) fb.textContent = "スイスイ すすんでいるよ！";
        }
        renderButtons();
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと！オレンジ色に ひかっている ボタンを おしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
