import { playGood, playTone, playTryAgain } from "../sound.js";

const INSTRUMENTS = [
  { id: "church", label: "⛪ 教会", freq: 659.25 },
  { id: "temple", label: "🛕 お寺", freq: 392.0 },
  { id: "shrine", label: "⛩️ 神社", freq: 880.0 },
];

const STAGE_LENGTHS = [2, 3, 4];
const TOTAL_DIST = 143;

export function startInorinGame({ stage, finish }) {
  let stageIdx = 0;
  let seq = [];
  let inputPos = 0;
  let isPlaying = true;
  let done = false;
  const timers = new Set();
  const flashTimers = new Map();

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
    flashTimers.clear();
  }

  function flashButton(id) {
    const btn = stage.querySelector(`[data-inst="${id}"]`);
    const inst = INSTRUMENTS.find((x) => x.id === id);
    if (inst) playTone(inst.freq, 0.24, "triangle", 0.16);
    if (!btn) return;
    const prevTimer = flashTimers.get(id);
    if (prevTimer) {
      clearTimeout(prevTimer);
      timers.delete(prevTimer);
    }
    btn.className = "btn btn--green btn--lg";
    const timerId = addTimer(() => {
      flashTimers.delete(id);
      if (!done) btn.className = "btn btn--primary btn--lg";
    }, 340);
    flashTimers.set(id, timerId);
  }

  function playSequence() {
    clearAllTimers();
    isPlaying = true;
    inputPos = 0;
    const fb = stage.querySelector("#in-fb");
    if (fb) fb.textContent = "おてほんの じゅんばんを よく 聞いてね…";
    stage.querySelectorAll("[data-inst]").forEach((b) => {
      b.disabled = true;
      b.className = "btn btn--primary btn--lg";
    });

    seq.forEach((id, i) => {
      addTimer(() => {
        if (!done) flashButton(id);
      }, (i + 1) * 550);
    });

    addTimer(() => {
      if (done) return;
      isPlaying = false;
      if (fb) fb.textContent = "おなじ じゅんばんで タップして 鳴らそう！";
      stage.querySelectorAll("[data-inst]").forEach((b) => {
        b.disabled = false;
      });
    }, (seq.length + 1) * 550);
  }

  function startStage() {
    const len = STAGE_LENGTHS[stageIdx];
    seq = Array.from(
      { length: len },
      () => INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)].id
    );
    const dist = stageIdx === 0 ? 0 : Math.round((stageIdx / STAGE_LENGTHS.length) * TOTAL_DIST);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="in-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>ステージ <strong>${stageIdx + 1} / ${STAGE_LENGTHS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="in-bar" class="progress-fill" style="width:${(stageIdx / STAGE_LENGTHS.length) * 100}%;background:#4338ca;"></div>
        </div>
        <div style="text-align:center;">
          <button type="button" id="in-replay" class="btn btn--ghost" style="min-height:40px;font-size:0.9rem;">
            🔔 もういちど 聞く
          </button>
        </div>
        <div class="game-feedback" id="in-fb">おてほんの じゅんばんを よく 聞いてね…</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${INSTRUMENTS.map(
            (inst) => `
            <button type="button" class="btn btn--primary btn--lg" data-inst="${inst.id}" disabled
              style="min-height:82px;font-size:1.05rem;">
              ${inst.label}
            </button>`
          ).join("")}
        </div>
      </div>
    `;

    playSequence();
  }

  startStage();

  function onStageClick(e) {
    if (done) return;
    if (e.target.closest("#in-replay")) {
      playSequence();
      return;
    }
    const btn = e.target.closest("[data-inst]");
    if (!btn || isPlaying) return;

    const chosen = btn.dataset.inst;
    flashButton(chosen);

    const fb = stage.querySelector("#in-fb");
    if (chosen === seq[inputPos]) {
      inputPos += 1;
      if (inputPos >= seq.length) {
        playGood();
        stageIdx += 1;
        if (stageIdx >= STAGE_LENGTHS.length) {
          done = true;
          clearAllTimers();
          const distEl = stage.querySelector("#in-dist");
          const bar = stage.querySelector("#in-bar");
          if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
          if (bar) bar.style.width = "100%";
          if (fb) fb.textContent = "うつくしい ひびき！3つの 音が きれいに そろったよ！";
          addTimer(
            () => finish({ summary: "祈りの 三角ゾーンで 教会・お寺・神社の 3つの 音を きれいに かなでたよ！" }),
            700
          );
        } else {
          if (fb) fb.textContent = "きれい！つぎは もうすこし 長い 音あわせだよ！";
          isPlaying = true;
          addTimer(() => {
            if (!done) startStage();
          }, 700);
        }
      } else {
        if (fb) fb.textContent = `いいね！（${inputPos}/${seq.length}）`;
      }
    } else {
      playTryAgain();
      inputPos = 0;
      if (fb) fb.textContent = "おっと ちがう 音だったよ！「🔔 もういちど 聞く」も つかえるよ。";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    clearAllTimers();
    stage.removeEventListener("click", onStageClick);
  };
}
