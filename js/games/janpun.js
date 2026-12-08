import { playGood, playTap, playTryAgain } from "../sound.js";

const LEVELS = [
  { min: 32, max: 68, speed: 85 },
  { min: 38, max: 62, speed: 110 },
  { min: 42, max: 58, speed: 135 },
];

export function startJanpunGame({ stage, finish }) {
  const TARGET = LEVELS.length;
  let hits = 0;
  let done = false;
  let pos = 10;
  let dir = 1;
  let lastTime = 0;
  let rafId = null;
  let finishTimer = null;

  const first = LEVELS[0];
  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="jp-dist">0 / 90m</strong></span>
        <span>あと <strong id="jp-rem">${TARGET}</strong> かい</span>
      </div>
      <div class="progress-track">
        <div id="jp-bar" class="progress-fill" style="width:0%;background:#dc2626;"></div>
      </div>
      <div style="position:relative;height:38px;border-radius:999px;background:#e5e7eb;border:2px solid #cbd5e1;overflow:hidden;">
        <div id="jp-zone" style="position:absolute;left:${first.min}%;width:${first.max - first.min}%;top:0;bottom:0;background:rgba(34,197,94,0.35);border-left:2px dashed #16a34a;border-right:2px dashed #16a34a;transition:left 0.25s ease,width 0.25s ease;"></div>
        <div id="jp-cursor" style="position:absolute;top:3px;bottom:3px;width:16px;margin-left:-8px;border-radius:999px;background:#ea580c;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,0.3);left:10%;"></div>
      </div>
      <div class="game-feedback" id="jp-fb">みどりの ゾーンに きたら「⛷️ 大ジャンプ！」をタップ！</div>
      <button type="button" id="jp-jump-btn" class="btn btn--primary btn--xl" style="min-height:76px;font-size:1.25rem;">
        ⛷️ 大ジャンプ！
      </button>
    </div>
  `;

  const cursor = stage.querySelector("#jp-cursor");
  const zone = stage.querySelector("#jp-zone");

  function currentLevel() {
    return LEVELS[Math.min(hits, LEVELS.length - 1)];
  }

  function updateZone() {
    if (!zone) return;
    const lv = currentLevel();
    zone.style.left = `${lv.min}%`;
    zone.style.width = `${lv.max - lv.min}%`;
  }

  function tick(ts) {
    if (done) return;
    if (!lastTime) lastTime = ts;
    const dt = (ts - lastTime) / 1000;
    lastTime = ts;

    const lv = currentLevel();
    pos += dir * lv.speed * dt;
    if (pos >= 94) {
      pos = 94;
      dir = -1;
    } else if (pos <= 6) {
      pos = 6;
      dir = 1;
    }
    if (cursor) {
      cursor.style.left = `${pos.toFixed(1)}%`;
    }
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);

  function onStageClick(e) {
    const btn = e.target.closest("#jp-jump-btn");
    if (!btn || done) return;
    playTap();

    const lv = currentLevel();
    const fb = stage.querySelector("#jp-fb");
    if (pos >= lv.min && pos <= lv.max) {
      hits += 1;
      playGood();
      const dist = Math.min(90, hits * 30);
      const distEl = stage.querySelector("#jp-dist");
      const remEl = stage.querySelector("#jp-rem");
      const bar = stage.querySelector("#jp-bar");
      if (distEl) distEl.textContent = `${dist} / 90m`;
      if (remEl) remEl.textContent = String(Math.max(0, TARGET - hits));
      if (bar) bar.style.width = `${(hits / TARGET) * 100}%`;

      if (hits >= TARGET) {
        done = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (fb) fb.textContent = "やったー！90メートルの 地獄坂を かけあがった！！";
        finishTimer = setTimeout(
          () => finish({ summary: "90mの 急な 地獄坂を 大ジャンプで のぼりきったよ！" }),
          700
        );
      } else {
        updateZone();
        if (fb) {
          fb.textContent = `ナイスジャンプ！（${hits}/${TARGET}）つぎは ゾーンが せまく はやく なるぞ！`;
        }
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おしい！みどりの ゾーンの どまんなかを ねらってね！";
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
