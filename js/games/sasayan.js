import { playGood, playTap, playTryAgain } from "../sound.js";

const QUESTIONS = [
  {
    word: "こーひー",
    choices: ["こーひー", "こうちゃ", "みるくてぃ"],
  },
  {
    word: "きっさてん",
    choices: ["きっさてん", "ぱんやさん", "ケーキやさん"],
  },
  {
    word: "ささやき",
    choices: ["ささやき", "おおごえ", "わらうこえ"],
  },
];

export function startSasayanGame({ stage, finish }) {
  let qIndex = 0;
  let done = false;
  let isPlaying = false;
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

  function playWhisper(word) {
    clearAllTimers();
    isPlaying = true;
    const bubble = stage.querySelector("#ss-bubble");
    const btns = stage.querySelectorAll("[data-choice]");
    btns.forEach((b) => {
      b.disabled = true;
    });
    if (bubble) bubble.textContent = "「……（みみを すませてね）」";

    const chars = Array.from(word);
    chars.forEach((ch, idx) => {
      addTimer(() => {
        if (done) return;
        playTap();
        if (bubble) {
          bubble.textContent = `「… ${ch} …」`;
        }
      }, (idx + 1) * 450);
    });

    addTimer(() => {
      if (done) return;
      isPlaying = false;
      if (bubble) bubble.textContent = "「いま なんて ささやいたかな？」";
      stage.querySelectorAll("[data-choice]").forEach((b) => {
        b.disabled = false;
      });
    }, (chars.length + 1) * 450);
  }

  function renderQuestion() {
    const q = QUESTIONS[qIndex];
    const shuffled = [...q.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>もんだい: <strong>${qIndex + 1} / ${QUESTIONS.length}</strong></span>
          <span>ささやき聞きとり</span>
        </div>
        <div class="speech-box" id="ss-bubble" style="text-align:center;font-size:1.25rem;min-height:58px;display:flex;align-items:center;justify-content:center;">
          「……」
        </div>
        <div style="text-align:center;">
          <button type="button" id="ss-replay" class="btn btn--ghost" style="min-height:42px;font-size:0.9rem;">
            👂 もういちど 聞く
          </button>
        </div>
        <div class="game-feedback" id="ss-fb">1もじずつの ささやきを 聞いて、ことばを えらぼう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
                <button type="button" class="btn btn--primary btn--lg" data-choice="${c}" disabled>
                  ${c}
                </button>`
            )
            .join("")}
        </div>
      </div>
    `;

    playWhisper(q.word);
  }

  renderQuestion();

  function onStageClick(e) {
    if (done) return;
    if (e.target.closest("#ss-replay")) {
      playTap();
      playWhisper(QUESTIONS[qIndex].word);
      return;
    }

    const choiceBtn = e.target.closest("[data-choice]");
    if (!choiceBtn || isPlaying) return;

    const chosen = choiceBtn.dataset.choice;
    const fb = stage.querySelector("#ss-fb");

    if (chosen === QUESTIONS[qIndex].word) {
      choiceBtn.classList.remove("btn--primary", "btn--ghost");
      choiceBtn.classList.add("btn--green");
      isPlaying = true;
      playGood();
      qIndex += 1;
      if (qIndex >= QUESTIONS.length) {
        done = true;
        clearAllTimers();
        if (fb) fb.textContent = "大せいかい！ぜんぶの ささやきが 聞こえたね！";
        addTimer(
          () => finish({ summary: "ささやき坂で 3つの ささやきを ぜんぶ 聞きとったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "せいかい！つぎの ささやきも 聞いてみよう！";
        addTimer(() => {
          if (!done) renderQuestion();
        }, 650);
      }
    } else {
      choiceBtn.classList.remove("btn--primary");
      choiceBtn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "あれれ？もういちど よく 聞いて えらんでみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    clearAllTimers();
    stage.removeEventListener("click", onStageClick);
  };
}
