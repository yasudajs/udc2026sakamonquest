import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_DIST = 59;

export function startSpinmaruGame({ stage, finish }) {
  let dist = 0;
  let heat = 0;
  let done = false;
  let lastTime = 0;
  let rafId = null;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="sm-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>タイヤねつ: <strong id="sm-heat-txt">0%</strong></span>
      </div>
      <div class="progress-track">
        <div id="sm-bar" class="progress-fill" style="width:0%;background:#d97706;"></div>
      </div>
      <div style="font-size:0.82rem;color:#4b5563;margin-top:4px;">タイヤの温度（85%以上で ホイルスピン！）</div>
      <div class="progress-track" style="height:14px;">
        <div id="sm-heat-bar" class="progress-fill" style="width:0%;background:#16a34a;"></div>
      </div>
      <div class="game-feedback" id="sm-fb">「🚗 アクセル」で のぼりつつ、あつくなったら「🧊 冷やす」を押そう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-drive="gas" style="min-height:78px;font-size:1.15rem;">
          🚗 アクセル
        </button>
        <button type="button" class="btn btn--green btn--xl" data-drive="cool" style="min-height:78px;font-size:1.15rem;">
          🧊 冷やす
        </button>
      </div>
    </div>
  `;

  const heatBar = stage.querySelector("#sm-heat-bar");
  const heatTxt = stage.querySelector("#sm-heat-txt");
  const distEl = stage.querySelector("#sm-dist");
  const bar = stage.querySelector("#sm-bar");
  const fb = stage.querySelector("#sm-fb");

  function updateHeatUi() {
    const pct = Math.round(heat);
    if (heatTxt) heatTxt.textContent = `${pct}%`;
    if (heatBar) {
      heatBar.style.width = `${pct}%`;
      heatBar.style.background =
        heat >= 85 ? "#dc2626" : heat >= 55 ? "#f59e0b" : "#16a34a";
    }
  }

  function tick(ts) {
    if (done) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.1, (ts - lastTime) / 1000);
    lastTime = ts;

    if (heat > 0) {
      heat = Math.max(0, heat - 12 * dt);
      updateHeatUi();
    }
    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function onStageClick(e) {
    const btn = e.target.closest("[data-drive]");
    if (!btn || done) return;
    const action = btn.dataset.drive;

    if (action === "gas") {
      if (heat >= 85) {
        playTryAgain();
        heat = Math.max(60, heat - 10);
        updateHeatUi();
        if (fb) fb.textContent = "キュルルル！ホイルスピン！「🧊 冷やす」で タイヤを さそう！";
        return;
      }

      dist = Math.min(TOTAL_DIST, dist + 5);
      heat = Math.min(100, heat + 28);
      updateHeatUi();

      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (bar) bar.style.width = `${(dist / TOTAL_DIST) * 100}%`;

      if (dist >= TOTAL_DIST) {
        done = true;
        playGood();
        if (rafId) cancelAnimationFrame(rafId);
        if (fb) fb.textContent = "ぶーん！拝殿（はいでん）に とうちゃく！おみごと！";
        finishTimer = setTimeout(
          () => finish({ summary: "21どの 超きゅう坂 59mを ホイルスピンせずに のぼりきったよ！" }),
          700
        );
      } else if (heat >= 70) {
        playTap();
        if (fb) fb.textContent = "タイヤが あつくなってきたよ！そろそろ「🧊 冷やす」かも！";
      } else {
        playGood();
        if (fb) fb.textContent = "ぐんぐん のぼっているよ！";
      }
    } else if (action === "cool") {
      playTap();
      heat = Math.max(0, heat - 40);
      updateHeatUi();
      if (fb) fb.textContent = "ひんやり！タイヤが 落ち着いたよ！";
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
