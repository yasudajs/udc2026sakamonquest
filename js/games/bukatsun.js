import { playGood, playTap } from "../sound.js";

const DRILLS = [
  {
    name: "ダッシュ！",
    btn: "🏃 ダッシュ！",
    msg: "全力で 坂を かけあがろう！",
    barColor: "#ea580c",
    btnClass: "btn--primary",
    btnBg: "",
    btnShadow: "",
  },
  {
    name: "ジャンプ！",
    btn: "🤸 ジャンプ！",
    msg: "元気に ジャンプトレーニング！",
    barColor: "#16a34a",
    btnClass: "btn--green",
    btnBg: "",
    btnShadow: "",
  },
  {
    name: "ガッツポーズ！",
    btn: "💪 ガッツポーズ！",
    msg: "さいごは 気合いの ガッツポーズ！",
    barColor: "#0ea5e9",
    btnClass: "btn--primary",
    btnBg: "#0ea5e9",
    btnShadow: "0 4px 0 #0284c7",
  },
];
const TAPS_PER_DRILL = 4;
const TOTAL_TAPS = DRILLS.length * TAPS_PER_DRILL;
const TOTAL_DIST = 115;

export function startBukatsunGame({ stage, finish }) {
  let total = 0;
  let done = false;
  let finishTimer = null;

  function updateBars() {
    DRILLS.forEach((_, i) => {
      const seg = stage.querySelector(`#bk2-bar-${i}`);
      if (!seg) return;
      const filled = Math.max(0, Math.min(TAPS_PER_DRILL, total - i * TAPS_PER_DRILL));
      seg.style.width = `${(filled / TOTAL_TAPS) * 100}%`;
    });
  }

  function renderDrill() {
    const drillIdx = Math.min(DRILLS.length - 1, Math.floor(total / TAPS_PER_DRILL));
    const inDrill = total % TAPS_PER_DRILL;
    const drill = DRILLS[drillIdx];
    const dist = total >= TOTAL_TAPS ? TOTAL_DIST : Math.round((total / TOTAL_TAPS) * TOTAL_DIST);

    const distEl = stage.querySelector("#bk2-dist");
    const drillEl = stage.querySelector("#bk2-drill");
    const btn = stage.querySelector("#bk2-btn");
    const fb = stage.querySelector("#bk2-fb");

    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (drillEl) drillEl.textContent = `${drillIdx + 1} / ${DRILLS.length} (${inDrill}/${TAPS_PER_DRILL})`;
    updateBars();
    if (btn) {
      btn.textContent = drill.btn;
      btn.className = `btn ${drill.btnClass} btn--xl`;
      btn.style.background = drill.btnBg;
      btn.style.boxShadow = drill.btnShadow;
    }
    if (fb && total > 0 && inDrill === 0) {
      fb.textContent = `つぎの しゅもく！${drill.msg}`;
    }
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="bk2-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>しゅもく <strong id="bk2-drill">1 / ${DRILLS.length} (0/${TAPS_PER_DRILL})</strong></span>
      </div>
      <div class="progress-track" style="display:flex;">
        ${DRILLS.map(
          (d, i) => `<div id="bk2-bar-${i}" class="progress-fill" style="width:0%;background:${d.barColor};flex-shrink:0;"></div>`
        ).join("")}
      </div>
      <div class="game-feedback" id="bk2-fb">部活の 3しゅもくを 4かいずつ タップして やりきろう！</div>
      <button type="button" id="bk2-btn" class="btn btn--primary btn--xl" style="min-height:86px;font-size:1.3rem;">
        ${DRILLS[0].btn}
      </button>
    </div>
  `;

  function onStageClick(e) {
    if (!e.target.closest("#bk2-btn") || done) return;
    total += 1;

    if (total >= TOTAL_TAPS) {
      done = true;
      playGood();
      const distEl = stage.querySelector("#bk2-dist");
      const drillEl = stage.querySelector("#bk2-drill");
      const fb = stage.querySelector("#bk2-fb");
      if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
      if (drillEl) drillEl.textContent = `${DRILLS.length} / ${DRILLS.length} (完了！)`;
      updateBars();
      if (fb) fb.textContent = "おつかれさま！きみの ガッツ、さいこうだぜ！";
      finishTimer = setTimeout(
        () => finish({ summary: "3しゅもくの 部活トレーニングを やりきって 115mの 地獄坂を せいはしたぜ！" }),
        700
      );
      return;
    }

    if (total % TAPS_PER_DRILL === 0) {
      playGood();
    } else {
      playTap();
    }
    renderDrill();
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
