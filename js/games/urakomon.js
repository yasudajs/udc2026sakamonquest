import { playGood, playTap, playTryAgain } from "../sound.js";

const ROUNDS = [
  { min: 3, max: 4 },
  { min: 4, max: 5 },
  { min: 5, max: 6 },
];
const TOTAL_DIST = 66;

export function startUrakomonGame({ stage, finish }) {
  let roundIdx = 0;
  let targetCount = 3;
  let litSet = new Set();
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

  function renderGrid(showLit) {
    const grid = stage.querySelector("#uk-grid");
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 9 }, (_, i) => {
      const lit = showLit && litSet.has(i);
      return `
        <div style="height:52px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;
          background:${lit ? "#fef08a" : "#1e293b"};border:2px solid ${lit ? "#eab308" : "#334155"};transition:all 0.2s ease;">
          ${lit ? "💡" : "🌙"}
        </div>`;
    }).join("");
  }

  function showLights() {
    clearAllTimers();
    isShowing = true;
    renderGrid(true);
    const fb = stage.querySelector("#uk-fb");
    if (fb) fb.textContent = "💡 ガス灯が いくつ 光っているか かぞえてね！";
    stage.querySelectorAll("[data-ans]").forEach((b) => {
      b.disabled = true;
    });

    addTimer(() => {
      if (done) return;
      isShowing = false;
      renderGrid(false);
      if (fb) fb.textContent = "いくつ 光っていたかな？こたえを えらぼう！";
      stage.querySelectorAll("[data-ans]").forEach((b) => {
        b.disabled = false;
      });
    }, 1800);
  }

  function startRound() {
    const cfg = ROUNDS[roundIdx];
    targetCount = cfg.min + Math.floor(Math.random() * (cfg.max - cfg.min + 1));
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
    litSet = new Set(indices.slice(0, targetCount));

    const choices = [targetCount - 1, targetCount, targetCount + 1].sort(
      () => Math.random() - 0.5
    );
    const dist = roundIdx * 22;

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="uk-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>もんだい <strong>${roundIdx + 1} / ${ROUNDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="uk-bar" class="progress-fill" style="width:${(roundIdx / ROUNDS.length) * 100}%;background:#475569;"></div>
        </div>
        <div id="uk-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;background:#0f172a;border-radius:16px;"></div>
        <div style="text-align:center;">
          <button type="button" id="uk-replay" class="btn btn--ghost" style="min-height:40px;font-size:0.9rem;">
            👀 もういちど 見る
          </button>
        </div>
        <div class="game-feedback" id="uk-fb">💡 ガス灯が いくつ 光っているか かぞえてね！</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${choices
            .map(
              (n) => `
              <button type="button" class="btn btn--primary btn--lg" data-ans="${n}" disabled style="min-height:66px;font-size:1.3rem;">
                ${n} こ
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;

    showLights();
  }

  startRound();

  function onStageClick(e) {
    if (done) return;
    if (e.target.closest("#uk-replay")) {
      playTap();
      showLights();
      return;
    }
    const btn = e.target.closest("[data-ans]");
    if (!btn || isShowing) return;
    const ans = Number(btn.dataset.ans);
    const fb = stage.querySelector("#uk-fb");

    if (ans === targetCount) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      isShowing = true;
      playGood();
      roundIdx += 1;
      if (roundIdx >= ROUNDS.length) {
        done = true;
        clearAllTimers();
        const distEl = stage.querySelector("#uk-dist");
        const bar = stage.querySelector("#uk-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "大せいかい！うら道の ガス灯を ぜんぶ かぞえきったよ！";
        addTimer(
          () => finish({ summary: "ひみつの 裏道で 光る ガス灯の かずを 3かい ぜんぶ 当てたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `せいかい！${targetCount}こ だったね！つぎも 見てみよう！`;
        addTimer(() => {
          if (!done) startRound();
        }, 650);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "おしい！「👀 もういちど 見る」で たしかめてみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    clearAllTimers();
    stage.removeEventListener("click", onStageClick);
  };
}
