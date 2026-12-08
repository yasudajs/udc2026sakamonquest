import { playGood, playTap, playTryAgain } from "../sound.js";

const ITEM_TYPES = [
  { icon: "🍂", label: "おちば" },
  { icon: "🍁", label: "もみじ" },
  { icon: "🪨", label: "こいし" },
  { icon: "🍃", label: "はっぱ" },
  { icon: "🪵", label: "きのえだ" },
  { icon: "🌰", label: "どんぐり" },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function startMakimonGame({ stage, finish }) {
  const targets = shuffle(ITEM_TYPES).slice(0, 3);
  const targetMap = new Map(targets.map((t) => [t.icon, { ...t, left: 2 }]));
  const board = shuffle([...ITEM_TYPES, ...ITEM_TYPES]);

  let remaining = targets.length * 2;
  let done = false;
  let finishTimer = null;

  function renderTargetChips() {
    return targets
      .map((t) => {
        const info = targetMap.get(t.icon);
        const cleared = info && info.left <= 0;
        return `<span class="pill ${cleared ? "pill--green" : "pill--orange"}">${t.icon} ${t.label}${cleared ? " ✓" : ""}</span>`;
      })
      .join(" ");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のこり: <strong id="mk-rem">${remaining}</strong> こ</span>
        <span>勅使坂 おそうじ</span>
      </div>
      <div class="speech-box" style="margin:0;padding:10px 12px;text-align:center;">
        <div style="font-size:0.85rem;color:#4b5563;margin-bottom:6px;">あつめる 3しゅるい：</div>
        <div id="mk-targets" style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;">
          ${renderTargetChips()}
        </div>
      </div>
      <div class="game-feedback" id="mk-fb">おだいの 3しゅるいだけを タップして かたづけよう！</div>
      <div class="sweep-grid">
        ${board
          .map(
            (item, i) => `
              <button type="button" class="sweep-btn" data-sweep="${i}" data-icon="${item.icon}" aria-label="${item.label}">
                ${item.icon}
              </button>`
          )
          .join("")}
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-sweep]");
    if (!btn || btn.disabled || done) return;

    const icon = btn.dataset.icon;
    const targetInfo = targetMap.get(icon);
    const fb = stage.querySelector("#mk-fb");

    if (!targetInfo) {
      playTryAgain();
      if (fb) fb.textContent = "それは おだいと ちがうよ！おだいの 3しゅるいを さがそう！";
      return;
    }

    btn.disabled = true;
    btn.classList.add("sweep-btn--done");
    btn.textContent = "✨";
    targetInfo.left = Math.max(0, targetInfo.left - 1);
    remaining -= 1;
    playTap();

    const remEl = stage.querySelector("#mk-rem");
    const targetsEl = stage.querySelector("#mk-targets");
    if (remEl) remEl.textContent = String(remaining);
    if (targetsEl) targetsEl.innerHTML = renderTargetChips();

    if (remaining <= 0) {
      done = true;
      playGood();
      if (fb) fb.textContent = "ばっちり！おだいの 3しゅるいを ぜんぶ かたづけたよ！";
      finishTimer = setTimeout(
        () => finish({ summary: "勅使坂で おだいの 3しゅるいを きれいに かたづけたよ！" }),
        650
      );
    } else if (fb) {
      fb.textContent = `いいね！${targetInfo.label}を かたづけたよ（あと ${remaining}こ）`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
