import { playGood, playTap, playTryAgain } from "../sound.js";

export function startShinobinGame({ stage, finish }) {
  const GOAL = 10;
  let steps = 0;
  let watching = false;
  let timerId = null;
  let done = false;

  function render() {
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ ほすう: <strong id="sh-steps">${steps} / ${GOAL}</strong></span>
          <span>忍び坂</span>
        </div>
        <div id="sh-watch-box" class="stealth-stage">
          <div id="sh-lantern" style="font-size:2.4rem;">🏮</div>
          <div id="sh-watch-label" style="font-weight:800;font-size:1.1rem;">いまは 見てないよ！すすもう！</div>
        </div>
        <div class="progress-track">
          <div id="sh-bar" class="progress-fill" style="width:${(steps / GOAL) * 100}%;"></div>
        </div>
        <div class="game-feedback" id="sh-fb">ちょうちんが よそ見している あいだに タップ！</div>
        <button type="button" id="sh-step-btn" class="btn btn--primary btn--xl">
          🥷 こっそり すすむ！
        </button>
      </div>
    `;
  }

  function scheduleToggle() {
    if (done) return;
    const delay = watching ? 1100 + Math.random() * 600 : 1400 + Math.random() * 900;
    timerId = setTimeout(() => {
      watching = !watching;
      const box = stage.querySelector("#sh-watch-box");
      const lantern = stage.querySelector("#sh-lantern");
      const label = stage.querySelector("#sh-watch-label");
      if (box && lantern && label) {
        box.classList.toggle("stealth-stage--danger", watching);
        lantern.textContent = watching ? "👀🏮" : "🏮";
        label.textContent = watching ? "あっ！見ているよ！ストップ！" : "いまは 見てないよ！すすもう！";
      }
      scheduleToggle();
    }, delay);
  }

  function onStageClick(e) {
    const btn = e.target.closest("#sh-step-btn");
    if (!btn || done) return;
    const fb = stage.querySelector("#sh-fb");
    const stepEl = stage.querySelector("#sh-steps");
    const bar = stage.querySelector("#sh-bar");

    if (watching) {
      playTryAgain();
      steps = Math.max(0, steps - 1);
      if (fb) fb.textContent = "みつかった！1ぽ もどっちゃった！";
    } else {
      playTap();
      steps += 1;
      if (fb) fb.textContent = "いいぞ！しずかに すすんでる！";
    }

    if (stepEl) stepEl.textContent = `${steps} / ${GOAL}`;
    if (bar) bar.style.width = `${(steps / GOAL) * 100}%`;

    if (steps >= GOAL) {
      done = true;
      clearTimeout(timerId);
      playGood();
      if (fb) fb.textContent = "にんにん！ゴールに ついたよ！";
      setTimeout(() => finish({ summary: "みつからずに 10ぽ しのびきったよ！" }), 650);
    }
  }

  stage.addEventListener("click", onStageClick);
  render();
  scheduleToggle();

  return () => {
    clearTimeout(timerId);
    stage.removeEventListener("click", onStageClick);
  };
}
