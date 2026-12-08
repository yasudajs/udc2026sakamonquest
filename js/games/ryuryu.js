import { playGood, playTone, playTryAgain } from "../sound.js";

export function startRyuryuGame({ stage, finish }) {
  const TOTAL_ROUNDS = 3;
  let round = 0;
  let playerTotalMs = 0;
  let ryuTotalMs = 0;
  let phase = "wait"; // "wait" | "go" | "done"
  let goAt = 0;
  let waitTimer = null;
  let roundTimer = null;

  function render() {
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>だい ${round + 1} / ${TOTAL_ROUNDS} しょうぶ</span>
          <span>ごうけい: ${playerTotalMs}ms</span>
        </div>
        <div class="game-feedback" id="rr-fb">「いま だ！」が 出たら すばやく タップしよう！</div>
        <button type="button" id="rr-pad" class="duel-pad">
          <span style="font-size:1.5rem;">よーい…</span>
          <span style="font-size:0.9rem;color:#64748b;">まだ おさないでね</span>
        </button>
      </div>
    `;
  }

  function startRound() {
    clearTimeout(waitTimer);
    clearTimeout(roundTimer);
    phase = "wait";
    render();

    const delay = 1200 + Math.floor(Math.random() * 1800);
    waitTimer = setTimeout(() => {
      phase = "go";
      goAt = performance.now();
      playTone(880, 0.12, "triangle", 0.15);
      const pad = stage.querySelector("#rr-pad");
      if (pad) {
        pad.classList.add("duel-pad--go");
        pad.innerHTML = `<span style="font-size:1.8rem;">⚡ いま だ！</span><span>タップ！！</span>`;
      }
    }, delay);
  }

  function nextOrFinish() {
    round += 1;
    roundTimer = setTimeout(() => {
      if (round >= TOTAL_ROUNDS) {
        const won = playerTotalMs <= ryuTotalMs;
        finish({
          won,
          summary: `きみ: ${playerTotalMs}ms ／ りゅうりゅう: ${ryuTotalMs}ms（${won ? "きみの かち！" : "りゅうりゅうの かち！"}）`,
        });
      } else {
        startRound();
      }
    }, 1050);
  }

  function onStageClick(e) {
    const pad = e.target.closest("#rr-pad");
    if (!pad || phase === "done") return;
    const fb = stage.querySelector("#rr-fb");

    if (phase === "wait") {
      clearTimeout(waitTimer);
      phase = "done";
      playTryAgain();
      const ryuMs = 420 + Math.floor(Math.random() * 160);
      playerTotalMs += 1000;
      ryuTotalMs += ryuMs;
      if (fb) fb.textContent = "まだだよ！おてつき で この回は りゅうりゅうの かち。";
      nextOrFinish();
      return;
    }

    if (phase === "go") {
      phase = "done";
      const reaction = Math.round(performance.now() - goAt);
      const ryuMs = 430 + Math.floor(Math.random() * 180);
      playerTotalMs += reaction;
      ryuTotalMs += ryuMs;
      playGood();
      if (fb) {
        fb.textContent = `きみ ${reaction}ms ／ りゅうりゅう ${ryuMs}ms！${reaction <= ryuMs ? "はやい！" : "おしい！"}`;
      }
      nextOrFinish();
    }
  }

  stage.addEventListener("click", onStageClick);
  startRound();

  return () => {
    clearTimeout(waitTimer);
    clearTimeout(roundTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
