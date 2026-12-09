import { playGood, playTap } from "../sound.js";

const TOTAL_DIST = 89;
const ZONE_MIN = 35;
const ZONE_MAX = 68;

export function startTorotoronGame({ stage, finish }) {
  let pace = 48;
  let dist = 0;
  let done = false;
  let lastTime = 0;
  let rafId = null;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>あるいた きょり: <strong id="tr-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>ゆっくり ペース</span>
      </div>
      <div class="progress-track">
        <div id="tr-bar" class="progress-fill" style="width:0%;background:#15803d;"></div>
      </div>
      <div style="margin-top:6px;font-size:0.85rem;color:#4b5563;text-align:center;">
        みどりの ゾーンに ペースを あわせてね
      </div>
      <div style="position:relative;height:36px;border-radius:999px;background:#e5e7eb;border:2px solid #cbd5e1;overflow:hidden;">
        <div style="position:absolute;left:${ZONE_MIN}%;width:${ZONE_MAX - ZONE_MIN}%;top:0;bottom:0;background:rgba(34,197,94,0.35);border-left:2px dashed #16a34a;border-right:2px dashed #16a34a;"></div>
        <div id="tr-cursor" style="position:absolute;top:3px;bottom:3px;width:16px;margin-left:-8px;border-radius:999px;background:#15803d;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,0.3);left:48%;"></div>
      </div>
      <div class="game-feedback" id="tr-fb">ちょうどいい トロトロペース！</div>
      <button type="button" id="tr-step-btn" class="btn btn--green btn--xl" style="min-height:76px;font-size:1.2rem;">
        🐌 ゆっくり いっぽ
      </button>
    </div>
  `;

  const cursor = stage.querySelector("#tr-cursor");
  const distEl = stage.querySelector("#tr-dist");
  const bar = stage.querySelector("#tr-bar");
  const fb = stage.querySelector("#tr-fb");

  function tick(ts) {
    if (done) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.1, (ts - lastTime) / 1000);
    lastTime = ts;

    pace = Math.max(0, pace - 22 * dt);

    if (pace >= ZONE_MIN && pace <= ZONE_MAX) {
      dist = Math.min(TOTAL_DIST, dist + 18 * dt);
      if (fb) fb.textContent = "ちょうどいい トロトロペース！ぐんぐん すすむよ〜";
    } else if (pace < ZONE_MIN) {
      if (fb) fb.textContent = "もうすこし ゆっくり タップしよう〜";
    } else {
      if (fb) fb.textContent = "はやいよ〜 すこし 待ってね！";
    }

    if (cursor) cursor.style.left = `${pace.toFixed(1)}%`;
    if (distEl) distEl.textContent = `${Math.floor(dist)} / ${TOTAL_DIST}m`;
    if (bar) bar.style.width = `${(dist / TOTAL_DIST) * 100}%`;

    if (dist >= TOTAL_DIST) {
      done = true;
      playGood();
      if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
      if (bar) bar.style.width = "100%";
      if (fb) fb.textContent = "やったー！89mの トロトロ坂を きもちよく のぼりきったよ〜！";
      finishTimer = setTimeout(
        () => finish({ summary: "あせらず ゆっくり、89mの トロトロ坂を きもちよく のぼったよ！" }),
        700
      );
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function onStageClick(e) {
    if (!e.target.closest("#tr-step-btn") || done) return;
    playTap();
    pace = Math.min(100, pace + 16);
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
