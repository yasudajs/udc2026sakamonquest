import { playGood, playTone, playTryAgain } from "../sound.js";

export function startHoshiminGame({ stage, finish }) {
  const lengths = [3, 4, 5];
  const freqs = [523.25, 587.33, 659.25, 783.99];
  let round = 0;
  let seq = [];
  let userStep = 0;
  let accepting = false;
  const timers = [];

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function clearAllTimers() {
    while (timers.length) clearTimeout(timers.pop());
  }

  function renderStage() {
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>だい ${round + 1} / 3 もん</span>
          <span id="hs-step">0 / ${lengths[round]}</span>
        </div>
        <div class="game-feedback" id="hs-fb">あかりが 光る じゅんばんを みていてね…</div>
        <div class="lantern-stage">
          ${[0, 1, 2, 3]
            .map(
              (i) => `
              <button type="button" class="lantern-btn" data-lantern="${i}">
                <span style="font-size:1.6rem;">🏮</span>
                <span>あかり ${i + 1}</span>
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function flashLantern(idx, duration = 420) {
    const btn = stage.querySelector(`[data-lantern="${idx}"]`);
    if (!btn) return;
    btn.classList.add("lantern-btn--lit");
    playTone(freqs[idx], 0.25, "sine", 0.14);
    later(() => {
      btn.classList.remove("lantern-btn--lit");
    }, duration);
  }

  function playSequence() {
    accepting = false;
    userStep = 0;
    const fb = stage.querySelector("#hs-fb");
    const stepEl = stage.querySelector("#hs-step");
    if (fb) fb.textContent = "よく みていてね…";
    if (stepEl) stepEl.textContent = `0 / ${seq.length}`;

    seq.forEach((lanternIdx, i) => {
      later(() => {
        flashLantern(lanternIdx, 420);
        if (i === seq.length - 1) {
          later(() => {
            accepting = true;
            if (fb) fb.textContent = "おなじ じゅんばんで タップしよう！";
          }, 520);
        }
      }, 650 * (i + 1));
    });
  }

  function startRound() {
    clearAllTimers();
    const len = lengths[round];
    seq = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
    renderStage();
    playSequence();
  }

  function onStageClick(e) {
    const btn = e.target.closest("[data-lantern]");
    if (!btn || !accepting) return;
    const idx = parseInt(btn.dataset.lantern, 10);
    flashLantern(idx, 240);

    const fb = stage.querySelector("#hs-fb");
    const stepEl = stage.querySelector("#hs-step");

    if (idx === seq[userStep]) {
      userStep += 1;
      if (stepEl) stepEl.textContent = `${userStep} / ${seq.length}`;
      if (userStep >= seq.length) {
        accepting = false;
        playGood();
        if (fb) fb.textContent = "きれいな あかりが ともったよ！";
        round += 1;
        later(() => {
          if (round >= lengths.length) {
            finish({ summary: "3つすべての あかりを ともしたよ！" });
          } else {
            startRound();
          }
        }, 900);
      }
    } else {
      accepting = false;
      playTryAgain();
      if (fb) fb.textContent = "おしい！もういちど 光る じゅんばんを みてみよう。";
      later(() => playSequence(), 900);
    }
  }

  stage.addEventListener("click", onStageClick);
  startRound();

  return () => {
    clearAllTimers();
    stage.removeEventListener("click", onStageClick);
  };
}
