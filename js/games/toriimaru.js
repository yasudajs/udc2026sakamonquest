import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_PULLS = 5;
const PULL_DIST = 64;
const TOTAL_DIST = TOTAL_PULLS * PULL_DIST;

export function startToriimaruGame({ stage, finish }) {
  let pulls = 0;
  let phase = "wait"; // "wait" | "signal"
  let done = false;
  const timers = new Set();

  function addTimer(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  function setBanner(text, isSignal) {
    const banner = stage.querySelector("#tm-banner");
    if (!banner) return;
    banner.textContent = text;
    banner.style.background = isSignal ? "#fef08a" : "#fff1f2";
    banner.style.borderColor = isSignal ? "#eab308" : "#fecdd3";
    banner.style.color = isSignal ? "#92400e" : "#881337";
  }

  function startWaitPhase() {
    if (done) return;
    clearAllTimers();
    phase = "wait";
    setBanner("🏮 リーダーが かまえているよ… まだ 待ってね！", false);

    const delay = 1000 + Math.floor(Math.random() * 1200);
    addTimer(() => {
      if (done) return;
      phase = "signal";
      playTap();
      setBanner("✨ シャン！せーの！いま ひっぱれー！！", true);

      addTimer(() => {
        if (done || phase !== "signal") return;
        const fb = stage.querySelector("#tm-fb");
        if (fb) fb.textContent = "あ、タイミングを のがした！つぎの「せーの！」で いこう！";
        startWaitPhase();
      }, 1600);
    }, delay);
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>はこんだ きょり: <strong id="tm-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="tm-rem">${TOTAL_PULLS}</strong> かい</span>
      </div>
      <div class="progress-track">
        <div id="tm-bar" class="progress-fill" style="width:0%;background:#be123c;"></div>
      </div>
      <div id="tm-banner" class="speech-box" style="text-align:center;font-size:1.15rem;font-weight:800;border:2px solid #fecdd3;transition:all 0.15s ease;">
        🏮 リーダーが かまえているよ… まだ 待ってね！
      </div>
      <div class="game-feedback" id="tm-fb">「せーの！」の 合図が でたら ボタンを タップしよう！</div>
      <button type="button" id="tm-pull-btn" class="btn btn--primary btn--xl" style="min-height:80px;font-size:1.25rem;">
        🪨 せーの！ひっぱる！
      </button>
    </div>
  `;

  startWaitPhase();

  function onStageClick(e) {
    if (!e.target.closest("#tm-pull-btn") || done) return;
    const fb = stage.querySelector("#tm-fb");

    if (phase === "signal") {
      clearAllTimers();
      playGood();
      pulls += 1;
      const dist = pulls * PULL_DIST;
      const distEl = stage.querySelector("#tm-dist");
      const remEl = stage.querySelector("#tm-rem");
      const bar = stage.querySelector("#tm-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, TOTAL_PULLS - pulls));
      if (bar) bar.style.width = `${(pulls / TOTAL_PULLS) * 100}%`;

      if (pulls >= TOTAL_PULLS) {
        done = true;
        setBanner("🎉 大鳥居の 大きな 石が とどいたぞ！！", true);
        if (fb) fb.textContent = "やったー！みんなで 息を あわせて 320m はこびきったよ！";
        addTimer(
          () => finish({ summary: "みんなで 息を あわせて、大鳥居の 大きな 石を 320m はこびきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `よいしょー！大きく すすんだよ！（${pulls}/${TOTAL_PULLS}）`;
        startWaitPhase();
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "まだだよ！「せーの！」の 合図を 待ってね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    clearAllTimers();
    stage.removeEventListener("click", onStageClick);
  };
}
