import { playGood, playTap, playTryAgain } from "../sound.js";

const STEPS = [
  { text: "🌿 まっすぐな 道！パカパカ すすもう！", answer: "trot" },
  { text: "⚠️ 急カーブだ！ゆっくり すすもう！", answer: "slow" },
  { text: "⚠️ もうひとつ 急カーブ！ゆっくり ね！", answer: "slow" },
  { text: "🌿 ひらけた 道だ！パカパカ すすもう！", answer: "trot" },
  { text: "⚠️ さいごの カーブ！ゆっくり 安全に！", answer: "slow" },
];
const TOTAL_DIST = 158;

export function startUmakkoGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>あるいた きょり: <strong id="um-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="um-rem">${STEPS.length}</strong> か所</span>
      </div>
      <div class="progress-track">
        <div id="um-bar" class="progress-fill" style="width:0%;background:#92400e;"></div>
      </div>
      <div class="speech-box" id="um-prompt" style="text-align:center;font-size:1.08rem;font-weight:700;">
        ${STEPS[0].text}
      </div>
      <div class="game-feedback" id="um-fb">「🐴 ゆっくり」か「🏇 パカパカ」を えらぼう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--green btn--xl" data-pace="slow" style="min-height:78px;font-size:1.15rem;">
          🐴 ゆっくり
        </button>
        <button type="button" class="btn btn--primary btn--xl" data-pace="trot" style="min-height:78px;font-size:1.15rem;">
          🏇 パカパカ
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-pace]");
    if (!btn || done || nextTimer) return;
    playTap();
    const pace = btn.dataset.pace;
    const current = STEPS[idx];
    const fb = stage.querySelector("#um-fb");
    const promptEl = stage.querySelector("#um-prompt");

    if (pace === current.answer) {
      playGood();
      idx += 1;
      const dist = idx >= STEPS.length ? TOTAL_DIST : Math.round((idx / STEPS.length) * TOTAL_DIST);
      const distEl = stage.querySelector("#um-dist");
      const remEl = stage.querySelector("#um-rem");
      const bar = stage.querySelector("#um-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, STEPS.length - idx));
      if (bar) bar.style.width = `${(idx / STEPS.length) * 100}%`;

      if (idx >= STEPS.length) {
        done = true;
        if (fb) fb.textContent = "ヒヒーン！すべらずに 158m あるききったよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "お馬さんと 息をあわせて、158mの 馬落し坂を 安全に のぼりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "ナイス！つぎの 道も よく 見てね！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done && promptEl) promptEl.textContent = STEPS[idx].text;
        }, 420);
      }
    } else {
      playTryAgain();
      if (fb) {
        fb.textContent =
          current.answer === "slow"
            ? "おっと 急カーブ！「🐴 ゆっくり」で 安全に まがろう！"
            : "まっすぐな 道だよ！「🏇 パカパカ」で すすもう！";
      }
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
