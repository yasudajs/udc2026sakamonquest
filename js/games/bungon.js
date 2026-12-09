import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_ROUNDS = 3;
const TOTAL_DIST = 229;

export function startBungonGame({ stage, finish }) {
  let round = 0;
  let orbPos = 0;
  let isShowing = true;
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

  function renderLanterns(reveal) {
    const grid = stage.querySelector("#bg-grid");
    if (!grid) return;
    grid.innerHTML = [0, 1, 2, 3]
      .map((i) => {
        const showOrb = reveal && i === orbPos;
        return `
          <button type="button" class="btn ${showOrb ? "btn--green" : "btn--primary"} btn--xl"
            data-lan="${i}" ${reveal ? "disabled" : ""} style="min-height:82px;font-size:1.7rem;">
            ${showOrb ? "🦊✨" : "🏮"}
          </button>`;
      })
      .join("");
  }

  function playPeek() {
    clearAllTimers();
    isShowing = true;
    renderLanterns(true);
    const fb = stage.querySelector("#bg-fb");
    if (fb) fb.textContent = "🦊✨ きつねの 玉が どこに かくれるか よく 見てね！";

    addTimer(() => {
      if (done) return;
      isShowing = false;
      renderLanterns(false);
      if (fb) fb.textContent = "どの とうろうに かくれたかな？タップして 当てよう！";
    }, 1100);
  }

  function startRound() {
    orbPos = Math.floor(Math.random() * 4);
    const dist = round === 0 ? 0 : Math.round((round / TOTAL_ROUNDS) * TOTAL_DIST);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="bg-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>もんだい <strong>${round + 1} / ${TOTAL_ROUNDS}</strong></span>
        </div>
        <div class="progress-track">
          <div id="bg-bar" class="progress-fill" style="width:${(round / TOTAL_ROUNDS) * 100}%;background:#ea580c;"></div>
        </div>
        <div style="text-align:center;">
          <button type="button" id="bg-replay" class="btn btn--ghost" style="min-height:40px;font-size:0.9rem;">
            👀 もういちど 見る
          </button>
        </div>
        <div class="game-feedback" id="bg-fb">🦊✨ きつねの 玉が どこに かくれるか よく 見てね！</div>
        <div id="bg-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;"></div>
      </div>
    `;

    playPeek();
  }

  startRound();

  function onStageClick(e) {
    if (done) return;
    if (e.target.closest("#bg-replay")) {
      playTap();
      playPeek();
      return;
    }
    const btn = e.target.closest("[data-lan]");
    if (!btn || isShowing) return;
    const chosen = Number(btn.dataset.lan);
    const fb = stage.querySelector("#bg-fb");

    if (chosen === orbPos) {
      playGood();
      btn.textContent = "🦊✨";
      btn.className = "btn btn--green btn--xl";
      round += 1;
      if (round >= TOTAL_ROUNDS) {
        done = true;
        clearAllTimers();
        const distEl = stage.querySelector("#bg-dist");
        const bar = stage.querySelector("#bg-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "コンコン！3かい ぜんぶ 見つけたね！";
        addTimer(
          () => finish({ summary: "安豊稲荷神社の きつねの 玉を 3かい ぜんぶ 見つけたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "大せいかい！つぎも よく 見ていてね！";
        isShowing = true;
        addTimer(() => {
          if (!done) startRound();
        }, 700);
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと ここじゃ ないみたい！「👀 もういちど 見る」も つかえるよ！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    clearAllTimers();
    stage.removeEventListener("click", onStageClick);
  };
}
