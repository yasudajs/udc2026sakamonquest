import { playGood, playTap, playTryAgain } from "../sound.js";

const TARGET_FLIGHTS = 3;
const TOTAL_DIST = 18;
const SPEEDS = [75, 90, 105];

export function startHikokinGame({ stage, finish }) {
  let flights = 0;
  let angle = 15;
  let dir = 1;
  let lastTime = 0;
  let done = false;
  let rafId = null;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>とんだ きょり: <strong id="hk2-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="hk2-rem">${TARGET_FLIGHTS}</strong> かい</span>
      </div>
      <div class="progress-track">
        <div id="hk2-bar" class="progress-fill" style="width:0%;background:#0284c7;"></div>
      </div>
      <div style="position:relative;height:38px;border-radius:999px;background:#e0f2fe;border:2px solid #7dd3fc;overflow:hidden;">
        <div style="position:absolute;left:35%;width:30%;top:0;bottom:0;background:rgba(34,197,94,0.35);border-left:2px dashed #16a34a;border-right:2px dashed #16a34a;"></div>
        <div id="hk2-cursor" style="position:absolute;top:50%;transform:translate(-50%,-50%);font-size:1.35rem;left:15%;">✈️</div>
      </div>
      <div class="game-feedback" id="hk2-fb">みどりの ゾーンで「✈️ とばす！」をタップしよう！</div>
      <button type="button" id="hk2-launch" class="btn btn--primary btn--xl" style="min-height:80px;font-size:1.25rem;">
        ✈️ とばす！
      </button>
    </div>
  `;

  const cursorEl = stage.querySelector("#hk2-cursor");

  function tick(ts) {
    if (done) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.1, (ts - lastTime) / 1000);
    lastTime = ts;

    const spd = SPEEDS[Math.min(flights, SPEEDS.length - 1)];
    angle += dir * spd * dt;
    if (angle >= 85) {
      angle = 85;
      dir = -1;
    } else if (angle <= 10) {
      angle = 10;
      dir = 1;
    }
    if (cursorEl) cursorEl.style.left = `${angle.toFixed(1)}%`;
    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function onStageClick(e) {
    if (!e.target.closest("#hk2-launch") || done) return;
    playTap();
    const fb = stage.querySelector("#hk2-fb");

    if (angle >= 35 && angle <= 65) {
      playGood();
      flights += 1;
      const dist = flights * 6;
      const distEl = stage.querySelector("#hk2-dist");
      const remEl = stage.querySelector("#hk2-rem");
      const bar = stage.querySelector("#hk2-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, TARGET_FLIGHTS - flights));
      if (bar) bar.style.width = `${(flights / TARGET_FLIGHTS) * 100}%`;

      if (flights >= TARGET_FLIGHTS) {
        done = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (fb) fb.textContent = "大空へ ビューンと とんだよ！きもちいいね！";
        finishTimer = setTimeout(
          () => finish({ summary: "ちょうどいい 角度で 紙ひこうきを 3かい とばして、18mの ひこうき坂を クリアしたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `ナイスフライト！（${flights}/${TARGET_FLIGHTS}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おしい！みどりの ゾーンの まんなかを ねらってね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
