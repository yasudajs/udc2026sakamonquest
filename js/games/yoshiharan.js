import { playGood, playTryAgain } from "../sound.js";

const TARGET = 6;
const TOTAL_DIST = 114;

export function startYoshiharanGame({ stage, finish }) {
  let climbs = 0;
  let isTailwind = true;
  let done = false;
  let windTimer = null;
  let finishTimer = null;

  function renderWind() {
    const box = stage.querySelector("#yh-wind");
    if (!box) return;
    box.textContent = isTailwind
      ? "🍃 おい風！いま のぼろう！"
      : "💨 向かい風… ちょっと 待ってね！";
    box.style.background = isTailwind ? "#dcfce7" : "#f1f5f9";
    box.style.borderColor = isTailwind ? "#16a34a" : "#cbd5e1";
    box.style.color = isTailwind ? "#166534" : "#475569";
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="yh-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="yh-rem">${TARGET}</strong> かい</span>
      </div>
      <div class="progress-track">
        <div id="yh-bar" class="progress-fill" style="width:0%;background:#15803d;"></div>
      </div>
      <div id="yh-wind" class="speech-box" style="text-align:center;font-size:1.15rem;font-weight:800;border:2px solid #16a34a;"></div>
      <div class="game-feedback" id="yh-fb">「🍃 おい風！」の ときに ボタンを タップしよう！</div>
      <button type="button" id="yh-climb-btn" class="btn btn--primary btn--xl" style="min-height:80px;font-size:1.25rem;">
        🥾 ぐんっと のぼる！
      </button>
    </div>
  `;

  renderWind();

  windTimer = setInterval(() => {
    if (done) return;
    isTailwind = !isTailwind;
    renderWind();
  }, 1200);

  function onStageClick(e) {
    if (!e.target.closest("#yh-climb-btn") || done) return;
    const fb = stage.querySelector("#yh-fb");

    if (isTailwind) {
      playGood();
      climbs += 1;
      const dist = climbs * 19;
      const distEl = stage.querySelector("#yh-dist");
      const remEl = stage.querySelector("#yh-rem");
      const bar = stage.querySelector("#yh-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, TARGET - climbs));
      if (bar) bar.style.width = `${(climbs / TARGET) * 100}%`;

      if (climbs >= TARGET) {
        done = true;
        clearInterval(windTimer);
        if (fb) fb.textContent = "きもちいい 風だったね！114m のぼりきったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "おい風に のって、114mの 吉原坂の 石だんを のぼりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `おい風に のったよ！（${climbs}/${TARGET}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "向かい風だよ！「🍃 おい風」に なるのを 待ってね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (windTimer) clearInterval(windTimer);
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
