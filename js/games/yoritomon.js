import { playGood, playTap } from "../sound.js";

const TOTAL_DIST = 16;

export function startYoritomonGame({ stage, finish }) {
  let dist = 0;
  let done = false;
  let lastTime = 0;
  let rafId = null;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="yr-dist">0.0 / ${TOTAL_DIST}m</strong></span>
        <span>かたむき 30.5度！</span>
      </div>
      <div class="progress-track">
        <div id="yr-bar" class="progress-fill" style="width:0%;background:#991b1b;"></div>
      </div>
      <div class="game-feedback" id="yr-fb">急な 階段で すこしずつ 下がるぞ！連打で かけあがろう！</div>
      <button type="button" id="yr-climb-btn" class="btn btn--primary btn--xl" style="min-height:86px;font-size:1.3rem;">
        ⚔️ えいっ！のぼる！
      </button>
    </div>
  `;

  const distEl = stage.querySelector("#yr-dist");
  const bar = stage.querySelector("#yr-bar");
  const fb = stage.querySelector("#yr-fb");

  function tick(ts) {
    if (done) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.1, (ts - lastTime) / 1000);
    lastTime = ts;

    if (dist > 0) {
      dist = Math.max(0, dist - 0.8 * dt);
    }
    if (distEl) distEl.textContent = `${dist.toFixed(1)} / ${TOTAL_DIST}m`;
    if (bar) bar.style.width = `${(dist / TOTAL_DIST) * 100}%`;

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function onStageClick(e) {
    if (!e.target.closest("#yr-climb-btn") || done) return;
    dist = Math.min(TOTAL_DIST, dist + 2.2);

    if (dist >= TOTAL_DIST) {
      done = true;
      playGood();
      if (rafId) cancelAnimationFrame(rafId);
      if (distEl) distEl.textContent = `${TOTAL_DIST}.0 / ${TOTAL_DIST}m`;
      if (bar) bar.style.width = "100%";
      if (fb) fb.textContent = "天晴れ（あっぱれ）！30.5度の 頼朝坂を のぼりきったぞ！";
      finishTimer = setTimeout(
        () => finish({ summary: "かたむき 30.5度の 超急な 頼朝坂 16mを 気合いで のぼりきったぞ！" }),
        700
      );
    } else {
      playTap();
      if (fb) fb.textContent = `えいっ！あと ${(TOTAL_DIST - dist).toFixed(1)}m！`;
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
