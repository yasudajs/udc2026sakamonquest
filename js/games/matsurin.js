import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_STEPS = 6;
const TOTAL_DIST = 311;
const TREES = ["🌱", "🌿", "🌲", "🌲✨", "🌲🌲✨", "🎄✨"];
const CARE_OPTIONS = [
  { key: "water", msg: "💧 のどが かわいたよ！お水を ちょうだい！" },
  { key: "sun", msg: "☀️ おひさまを いっぱい あびたいな！" },
  { key: "cheer", msg: "🎵 げんきが でるように おうえん して！" },
];

export function startMatsurinGame({ stage, finish }) {
  let step = 0;
  let need = CARE_OPTIONS[Math.floor(Math.random() * CARE_OPTIONS.length)];
  let done = false;
  let finishTimer = null;

  function renderState() {
    const dist = step === 0 ? 0 : step >= TOTAL_STEPS ? TOTAL_DIST : Math.round((step / TOTAL_STEPS) * TOTAL_DIST);
    const distEl = stage.querySelector("#mt-dist");
    const stepEl = stage.querySelector("#mt-step");
    const bar = stage.querySelector("#mt-bar");
    const treeEl = stage.querySelector("#mt-tree");
    const msgEl = stage.querySelector("#mt-msg");

    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (stepEl) stepEl.textContent = `${step} / ${TOTAL_STEPS}`;
    if (bar) bar.style.width = `${(step / TOTAL_STEPS) * 100}%`;
    if (treeEl) treeEl.textContent = TREES[Math.min(step, TREES.length - 1)];
    if (msgEl) msgEl.textContent = need.msg;
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="mt-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>おせわ <strong id="mt-step">0 / ${TOTAL_STEPS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="mt-bar" class="progress-fill" style="width:0%;background:#166534;"></div>
      </div>
      <div style="background:#f0fdf4;border:2px solid #86efac;border-radius:16px;padding:12px;text-align:center;">
        <div id="mt-tree" style="font-size:3rem;line-height:1.2;">🌱</div>
        <div id="mt-msg" style="margin-top:6px;font-weight:800;color:#166534;"></div>
      </div>
      <div class="game-feedback" id="mt-fb">まつりんが ほしい ものを タップして あげよう！</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <button type="button" class="btn btn--primary btn--lg" data-care="water" style="min-height:74px;">
          💧 水やり
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-care="sun" style="min-height:74px;">
          ☀️ おひさま
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-care="cheer" style="min-height:74px;">
          🎵 おうえん
        </button>
      </div>
    </div>
  `;

  renderState();

  function onStageClick(e) {
    const btn = e.target.closest("[data-care]");
    if (!btn || done) return;
    playTap();
    const care = btn.dataset.care;
    const fb = stage.querySelector("#mt-fb");

    if (care === need.key) {
      playGood();
      step += 1;
      if (step >= TOTAL_STEPS) {
        done = true;
        renderState();
        const msgEl = stage.querySelector("#mt-msg");
        if (msgEl) msgEl.textContent = "✨ りっぱな 松の木に そだったよ！！";
        if (fb) fb.textContent = "やったー！えんぎのいい 松ヶ枝が かんせい！";
        finishTimer = setTimeout(
          () => finish({ summary: "えんぎの いい 松ヶ枝を ぐんぐん 育てて 311mを クリアしたよ！" }),
          700
        );
      } else {
        const others = CARE_OPTIONS.filter((o) => o.key !== need.key);
        need = others[Math.floor(Math.random() * others.length)];
        renderState();
        if (fb) fb.textContent = `すくすく そだっているよ！（${step}/${TOTAL_STEPS}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "いまは べつの おせわが ほしいみたい！上の メッセージを 見てね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
