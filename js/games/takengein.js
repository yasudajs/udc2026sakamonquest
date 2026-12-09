import { playGood, playTap } from "../sound.js";

const TOTAL_DIST = 193;
const ZONE_MIN = 28;
const ZONE_MAX = 72;

export function startTakengeinGame({ stage, finish }) {
  let pos = 50;
  let vel = 18;
  let dist = 0;
  let done = false;
  let lastTime = 0;
  let rafId = null;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>竹ん芸: <strong id="tg-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>バランスを たもとう！</span>
      </div>
      <div class="progress-track">
        <div id="tg-bar" class="progress-fill" style="width:0%;background:#be123c;"></div>
      </div>
      <div style="position:relative;height:46px;border-radius:999px;background:#dcfce7;border:3px solid #16a34a;overflow:hidden;">
        <div style="position:absolute;left:${ZONE_MIN}%;width:${ZONE_MAX - ZONE_MIN}%;top:0;bottom:0;background:rgba(34,197,94,0.35);border-left:2px dashed #15803d;border-right:2px dashed #15803d;"></div>
        <div id="tg-fox" style="position:absolute;top:50%;transform:translate(-50%,-50%);font-size:1.7rem;left:50%;">🦊</div>
      </div>
      <div class="game-feedback" id="tg-fb">「⬅️ ひだりへ」「➡️ みぎへ」で 🦊を みどりの ゾーンに 保とう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-tilt="left" style="min-height:78px;font-size:1.2rem;">
          ⬅️ ひだりへ
        </button>
        <button type="button" class="btn btn--primary btn--xl" data-tilt="right" style="min-height:78px;font-size:1.2rem;">
          ➡️ みぎへ
        </button>
      </div>
    </div>
  `;

  const foxEl = stage.querySelector("#tg-fox");
  const distEl = stage.querySelector("#tg-dist");
  const bar = stage.querySelector("#tg-bar");
  const fb = stage.querySelector("#tg-fb");

  function tick(ts) {
    if (done) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.1, (ts - lastTime) / 1000);
    lastTime = ts;

    vel += (Math.random() - 0.5) * 90 * dt;
    vel = Math.max(-36, Math.min(36, vel));
    pos += vel * dt;
    if (pos < 6) {
      pos = 6;
      vel = Math.abs(vel);
    } else if (pos > 94) {
      pos = 94;
      vel = -Math.abs(vel);
    }

    if (pos >= ZONE_MIN && pos <= ZONE_MAX) {
      dist = Math.min(TOTAL_DIST, dist + 43 * dt);
      if (fb) fb.textContent = "おみごと！青竹の うえで ばっちり バランス！";
    } else {
      if (fb) fb.textContent = "おっと かたむいた！まんなかに もどそう！";
    }

    if (foxEl) foxEl.style.left = `${pos.toFixed(1)}%`;
    if (distEl) distEl.textContent = `${Math.floor(dist)} / ${TOTAL_DIST}m`;
    if (bar) bar.style.width = `${(dist / TOTAL_DIST) * 100}%`;

    if (dist >= TOTAL_DIST) {
      done = true;
      playGood();
      if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
      if (bar) bar.style.width = "100%";
      if (fb) fb.textContent = "大せいこう！みごとな 竹ん芸だったね！";
      finishTimer = setTimeout(
        () => finish({ summary: "若宮稲荷神社の 竹ん芸バランスを ばっちり きめて 193mを クリアしたよ！" }),
        700
      );
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function onStageClick(e) {
    const btn = e.target.closest("[data-tilt]");
    if (!btn || done) return;
    playTap();
    if (btn.dataset.tilt === "left") {
      pos = Math.max(6, pos - 12);
      vel = -10;
    } else {
      pos = Math.min(94, pos + 12);
      vel = 10;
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
