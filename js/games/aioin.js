import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_STEPS = 222;

export function startAioinGame({ stage, finish }) {
  let steps = 0;
  let stamina = 100;
  let done = false;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった 石だん: <strong id="ai-steps">0 / ${TOTAL_STEPS}段</strong></span>
        <span>体力: <strong id="ai-stm-txt">100%</strong></span>
      </div>
      <div class="progress-track">
        <div id="ai-bar" class="progress-fill" style="width:0%;background:#ea580c;"></div>
      </div>
      <div style="font-size:0.82rem;color:#4b5563;margin-top:4px;">たいりょくゲージ</div>
      <div class="progress-track" style="height:14px;">
        <div id="ai-stm-bar" class="progress-fill" style="width:100%;background:#16a34a;"></div>
      </div>
      <div class="game-feedback" id="ai-fb">体力を 見ながら 222だんを めざそう！</div>
      <div class="stack-actions">
        <button type="button" class="btn btn--primary btn--lg" data-move="dash" style="min-height:58px;">
          🏃 一気に のぼる (+18段 / 体力-25)
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-move="walk" style="min-height:58px;">
          🚶 コツコツ のぼる (+10段 / 体力-10)
        </button>
        <button type="button" class="btn btn--green btn--lg" data-move="drink" style="min-height:58px;">
          🥤 水分ほきゅう (体力+45)
        </button>
      </div>
    </div>
  `;

  function updateUi() {
    const stepsEl = stage.querySelector("#ai-steps");
    const bar = stage.querySelector("#ai-bar");
    const stmTxt = stage.querySelector("#ai-stm-txt");
    const stmBar = stage.querySelector("#ai-stm-bar");
    if (stepsEl) stepsEl.textContent = `${steps} / ${TOTAL_STEPS}段`;
    if (bar) bar.style.width = `${(steps / TOTAL_STEPS) * 100}%`;
    if (stmTxt) stmTxt.textContent = `${stamina}%`;
    if (stmBar) {
      stmBar.style.width = `${stamina}%`;
      stmBar.style.background =
        stamina <= 25 ? "#dc2626" : stamina <= 50 ? "#f59e0b" : "#16a34a";
    }
  }

  function onStageClick(e) {
    const btn = e.target.closest("[data-move]");
    if (!btn || done) return;
    const move = btn.dataset.move;
    const fb = stage.querySelector("#ai-fb");

    if (move === "drink") {
      playGood();
      stamina = Math.min(100, stamina + 45);
      updateUi();
      if (fb) fb.textContent = "ごくごく！体力が かいふくしたよ！";
      return;
    }

    const cost = move === "dash" ? 25 : 10;
    const gain = move === "dash" ? 18 : 10;

    if (stamina < cost) {
      playTryAgain();
      if (fb) fb.textContent = "体力がつかれたよ！「🥤 水分ほきゅう」で 回復しよう！";
      return;
    }

    stamina -= cost;
    steps = Math.min(TOTAL_STEPS, steps + gain);
    updateUi();

    if (steps >= TOTAL_STEPS) {
      done = true;
      playGood();
      if (fb) fb.textContent = "ピーッ！222だん 完全せいは！大浦展望公園に とうちゃく！";
      finishTimer = setTimeout(
        () => finish({ summary: "体力づくりを しながら、相生地獄坂の 222段を ぜんぶ のぼりきったよ！" }),
        700
      );
    } else {
      playTap();
      if (fb) fb.textContent = `あと ${TOTAL_STEPS - steps}段！その ちょうし！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
