import { playGood, playTap, playTryAgain } from "../sound.js";

const TARGET_PHOTOS = 3;
const TOTAL_DIST = 235;
const SPEEDS = [65, 80, 95];
const ZONE_WIDTHS = [40, 34, 28];

function getZone(idx) {
  const width = ZONE_WIDTHS[Math.min(idx, ZONE_WIDTHS.length - 1)];
  const left = (100 - width) / 2;
  return { left, width, right: left + width };
}

export function startKassuinGame({ stage, finish }) {
  let photos = 0;
  let pos = 12;
  let dir = 1;
  let lastTime = 0;
  let done = false;
  let rafId = null;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="ks-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>とった 写真: <strong id="ks-photos">0 / ${TARGET_PHOTOS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="ks-bar" class="progress-fill" style="width:0%;background:#db2777;"></div>
      </div>
      <div style="position:relative;height:56px;border-radius:14px;background:#fdf2f8;border:2px solid #f9a8d4;overflow:hidden;">
        <div id="ks-zone" style="position:absolute;left:30%;width:40%;top:0;bottom:0;background:rgba(34,197,94,0.22);border-left:2px dashed #16a34a;border-right:2px dashed #16a34a;transition:left 0.25s ease,width 0.25s ease;"></div>
        <div id="ks-target" style="position:absolute;top:50%;transform:translate(-50%,-50%);font-size:2rem;left:12%;">🏫</div>
      </div>
      <div class="game-feedback" id="ks-fb">🏫が みどりの わくに きたら「📷 パシャッ！」をタップ！</div>
      <button type="button" id="ks-shutter" class="btn btn--primary btn--xl" style="min-height:78px;font-size:1.25rem;">
        📷 パシャッ！
      </button>
    </div>
  `;

  const targetEl = stage.querySelector("#ks-target");
  const zoneEl = stage.querySelector("#ks-zone");

  function tick(ts) {
    if (done) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.1, (ts - lastTime) / 1000);
    lastTime = ts;

    const spd = SPEEDS[Math.min(photos, SPEEDS.length - 1)];
    pos += dir * spd * dt;
    if (pos >= 92) {
      pos = 92;
      dir = -1;
    } else if (pos <= 8) {
      pos = 8;
      dir = 1;
    }
    if (targetEl) targetEl.style.left = `${pos.toFixed(1)}%`;
    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function onStageClick(e) {
    if (!e.target.closest("#ks-shutter") || done) return;
    playTap();
    const fb = stage.querySelector("#ks-fb");

    const zone = getZone(photos);

    if (pos >= zone.left && pos <= zone.right) {
      playGood();
      photos += 1;
      const dist = photos >= TARGET_PHOTOS ? TOTAL_DIST : Math.round((photos / TARGET_PHOTOS) * TOTAL_DIST);
      const distEl = stage.querySelector("#ks-dist");
      const photosEl = stage.querySelector("#ks-photos");
      const bar = stage.querySelector("#ks-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (photosEl) photosEl.textContent = `${photos} / ${TARGET_PHOTOS}`;
      if (bar) bar.style.width = `${(photos / TARGET_PHOTOS) * 100}%`;

      if (photos >= TARGET_PHOTOS) {
        done = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (fb) fb.textContent = "バッチリ！3まい とも すてきな 写真が とれたよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "活水坂の すてきな 風景を 3まい バッチリ 撮影したよ！" }),
          700
        );
      } else {
        const nextZone = getZone(photos);
        if (zoneEl) {
          zoneEl.style.left = `${nextZone.left}%`;
          zoneEl.style.width = `${nextZone.width}%`;
        }
        if (fb) fb.textContent = `ナイスショット！（${photos}/${TARGET_PHOTOS}）つぎは わくが すこし せまく なるよ！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おしい！みどりの わくの まんなかを ねらってね！";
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
