import { playGood, playTap, playTryAgain } from "../sound.js";

export function startChurippunGame({ stage, finish }) {
  const symbols = ["🌷", "🌷", "⛵", "⛵", "🍽️", "🍽️", "🪨", "🪨"];
  for (let i = symbols.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [symbols[i], symbols[j]] = [symbols[j], symbols[i]];
  }

  const matched = new Set();
  let open = [];
  let locked = false;
  let pairsFound = 0;

  function render(msg = "おなじ 絵カードを 2まい ずつ 見つけよう！") {
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>そろった ペア: <strong>${pairsFound} / 4</strong></span>
          <span>丸山オランダ坂</span>
        </div>
        <div class="game-feedback" id="cp-fb">${msg}</div>
        <div class="memory-grid">
          ${symbols
            .map((sym, i) => {
              const isOpen = matched.has(i) || open.includes(i);
              return `
                <button type="button" class="memory-card ${isOpen ? "memory-card--open" : ""}" data-card="${i}">
                  ${isOpen ? sym : "❓"}
                </button>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function onStageClick(e) {
    const btn = e.target.closest("[data-card]");
    if (!btn || locked) return;
    const idx = parseInt(btn.dataset.card, 10);
    if (matched.has(idx) || open.includes(idx)) return;

    open.push(idx);
    playTap();
    render();

    if (open.length === 2) {
      const [a, b] = open;
      if (symbols[a] === symbols[b]) {
        matched.add(a);
        matched.add(b);
        open = [];
        pairsFound += 1;
        playGood();
        render("やったね！おなじ 絵が そろったよ！");
        if (pairsFound >= 4) {
          locked = true;
          setTimeout(() => finish({ summary: "4つの オランダ絵カードを 全部 そろえたよ！" }), 750);
        }
      } else {
        locked = true;
        playTryAgain();
        render("おしい！もういちど めくってみよう！");
        setTimeout(() => {
          open = [];
          locked = false;
          render();
        }, 750);
      }
    }
  }

  stage.addEventListener("click", onStageClick);
  render();
  return () => stage.removeEventListener("click", onStageClick);
}
