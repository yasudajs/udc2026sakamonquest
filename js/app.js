import { loadState, saveState, resetCleared } from "./storage.js";
import { setMuted, playTap, playMilestone, startEndingBgm, stopEndingBgm } from "./sound.js";
import { MONSTERS, renderMonsterSvg } from "./monsters.js";
import {
  MILESTONES,
  getRankInfo,
  isComplete,
  getActiveCompanionIds,
  getTotalLengthKmText,
  getCertificateMonsterIds,
  renderRankModalHtml,
  renderMilestoneModalHtml,
  renderEndingModalHtml,
  renderCertificateModalHtml,
  drawCertificateCanvas,
  downloadCertificatePng,
} from "./rewards.js";
import {
  initMap,
  refreshMapStates,
  focusSlopeOnMap,
  invalidateMapSize,
  startGpsWatch,
  locateUserOnce,
  renderSlopeDetailHtml,
  setTrialWalkerActive,
  setSelectedSlope,
  setMapType,
  walkToSlope,
} from "./map.js";
import { renderZukanHtml, setZukanTab, setZukanSort } from "./zukan.js";
import { renderQrSvg } from "./qrcode.js";
import {
  cleanupActiveGame,
  renderEncounterHtml,
  renderRuleHtml,
  mountMinigame,
  renderResultHtml,
  renderStoryCardHtml,
  renderErrorHtml,
} from "./games/common.js";

let appState = loadState();
let slopes = [];
let slopeById = new Map();
let deferredInstallPrompt = null;
let shareFeedbackTimer = null;
let certDrawTimer = null;
const monsterIdBySlopeId = new Map(
  Object.values(MONSTERS).map((m) => [m.slopeId, m.id])
);

function renderTitleMonstersPreview() {
  const preview = document.getElementById("title-monsters-preview");
  if (!preview) return;

  const clearedMonsterIds = [
    ...new Set(
      appState.clearedIds
        .map((slopeId) => monsterIdBySlopeId.get(slopeId))
        .filter(Boolean)
    ),
  ];

  if (clearedMonsterIds.length === 0) {
    preview.innerHTML = "";
    preview.classList.add("hidden");
    preview.classList.remove("title-monsters-preview--compact");
    return;
  }

  let displayIds = clearedMonsterIds;
  if (clearedMonsterIds.length >= 15) {
    displayIds = [...clearedMonsterIds];
    for (let i = displayIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [displayIds[i], displayIds[j]] = [displayIds[j], displayIds[i]];
    }
    displayIds = displayIds.slice(0, 14);
  }

  preview.classList.remove("hidden");
  preview.classList.toggle("title-monsters-preview--compact", displayIds.length < 7);
  preview.innerHTML = displayIds
    .map((id) => renderMonsterSvg(id, "happy"))
    .join("");
}

function renderTitleRewards() {
  const hero = document.querySelector(".title-hero");
  const rankBadge = document.getElementById("title-rank-badge");
  const completeActions = document.getElementById("title-complete-actions");
  if (!rankBadge || !completeActions) return;

  const sampleSlopes = slopes.filter((s) => s.is_sample);
  const totalSamples = sampleSlopes.length || 77;
  const clearedCount = sampleSlopes.filter((s) =>
    appState.clearedIds.includes(s.id)
  ).length;
  const complete = isComplete(appState.clearedIds, totalSamples);
  const rankInfo = getRankInfo(clearedCount, totalSamples);

  if (hero) {
    hero.classList.toggle("title-hero--master", complete);
  }

  if (clearedCount === 0) {
    rankBadge.classList.add("hidden");
    rankBadge.innerHTML = "";
  } else {
    rankBadge.classList.remove("hidden");
    rankBadge.classList.toggle("title-rank-badge--master", complete);
    rankBadge.innerHTML = `${rankInfo.current.icon} ${rankInfo.current.labelHtml}（${clearedCount}/${totalSamples}）`;
  }

  completeActions.classList.toggle("hidden", !complete);
}

function toggleMonsterSelection(currentIds, monsterId, maxCount = 4) {
  if (!MONSTERS[monsterId]) return currentIds;
  const idx = currentIds.indexOf(monsterId);
  if (idx >= 0) {
    if (currentIds.length <= 1) return currentIds;
    return currentIds.filter((id) => id !== monsterId);
  }
  const next = currentIds.length >= maxCount ? currentIds.slice(1) : [...currentIds];
  next.push(monsterId);
  return next;
}

function renderCertificatePreview() {
  const canvas = document.getElementById("cert-canvas");
  if (!canvas) return;
  const totalSlopes = slopes.filter((s) => s.is_sample).length || 77;
  const monsterIds = getCertificateMonsterIds(appState, slopeById);
  drawCertificateCanvas(canvas, {
    playerName: appState.playerName,
    completedAt: appState.completedAt,
    monsterIds,
    totalSlopes,
    totalLengthKmText: getTotalLengthKmText(slopes),
  });
}

const screenTitle = document.getElementById("screen-title");
const screenMap = document.getElementById("screen-map");
const slopeSheet = document.getElementById("slope-sheet");
const slopeSheetBody = document.getElementById("slope-sheet-body");
const modalOverlay = document.getElementById("modal-overlay");
const modalContent = document.getElementById("modal-content");
const btnTrialToggle = document.getElementById("btn-trial-toggle");
const btnMuteToggle = document.getElementById("btn-mute-toggle");
const gpsBanner = document.getElementById("gps-banner");
const btnGpsLocate = document.getElementById("btn-gps-locate");

function syncControls() {
  setMuted(appState.muted);
  if (btnMuteToggle) {
    btnMuteToggle.textContent = appState.muted ? "🔇" : "🔊";
    btnMuteToggle.classList.toggle("icon-btn--sound-on", !appState.muted);
  }
  if (btnTrialToggle) {
    btnTrialToggle.textContent = appState.trialMode ? "GPS: OFF" : "GPS: ON";
    btnTrialToggle.classList.toggle("chip-btn--active", !appState.trialMode);
  }
  if (btnGpsLocate) {
    if (appState.trialMode) {
      btnGpsLocate.innerHTML = '🚉 <ruby>長崎駅<rt>ながさきえき</rt></ruby>にもどる';
      btnGpsLocate.title = "長崎駅にもどる";
      btnGpsLocate.classList.add("fab-gps--station");
    } else {
      btnGpsLocate.innerHTML = '📍 <ruby>現在地<rt>げんざいち</rt></ruby>';
      btnGpsLocate.title = "現在地へ";
      btnGpsLocate.classList.remove("fab-gps--station");
    }
  }
  setTrialWalkerActive(appState.trialMode);
  const mapTypeButtons = document.querySelectorAll("#map-type-switch .map-type-btn");
  for (const btn of mapTypeButtons) {
    const isActive = btn.dataset.arg === appState.mapType;
    btn.classList.toggle("map-type-btn--active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  }
  setMapType(appState.mapType);
}

function showScreen(name, options = {}) {
  const { deferGps = false } = options;
  screenTitle.classList.toggle("screen--active", name === "title");
  screenMap.classList.toggle("screen--active", name === "map");
  if (name === "title") {
    renderTitleMonstersPreview();
    renderTitleRewards();
  } else if (name === "map") {
    initMap({
      slopes,
      getState: () => appState,
      onSlopeClick: (id) => openSlopeSheet(id),
      onGpsMatch: (slope, distM) => {
        const prefix = appState.trialMode ? "🚶" : "📍";
        gpsBanner.innerHTML = `
          <div>
            ${prefix} <strong><ruby>${slope.name}<rt>${slope.furigana}</rt></ruby></strong> の 近く（約${distM}m）だよ！
          </div>
          <button type="button" class="btn btn--primary" style="min-height:40px;padding:6px 14px;font-size:0.9rem;"
            data-act="start-encounter" data-arg="${slope.id}">
            さかもんに あう！
          </button>`;
        gpsBanner.classList.remove("hidden");
      },
    });
    invalidateMapSize();
    if (!deferGps) {
      startGpsWatch();
    }
  }
}

function openModal(html, options = {}) {
  const { closeOnBackdrop = false } = options;
  stopEndingBgm();
  modalOverlay.dataset.closeOnBackdrop = closeOnBackdrop ? "true" : "false";
  modalContent.innerHTML = html;
  modalOverlay.classList.remove("hidden");
}

function closeModal() {
  stopEndingBgm();
  cleanupActiveGame();
  delete modalOverlay.dataset.closeOnBackdrop;
  modalOverlay.classList.add("hidden");
  modalContent.innerHTML = "";
}

function openZukanModal() {
  openModal(renderZukanHtml(slopes, appState), { closeOnBackdrop: true });
}

function openSlopeSheet(slopeId) {
  const slope = slopeById.get(slopeId);
  if (!slope) return;
  setSelectedSlope(slopeId);
  slopeSheetBody.dataset.slopeId = slopeId;
  slopeSheetBody.innerHTML = renderSlopeDetailHtml(slope, appState);
  slopeSheet.classList.remove("hidden");
}

function closeSlopeSheet() {
  setSelectedSlope(null);
  slopeSheet.classList.add("hidden");
  slopeSheetBody.innerHTML = "";
}

function getShareUrl() {
  if (window.location.origin && window.location.origin !== "null") {
    return `${window.location.origin}${window.location.pathname}`;
  }
  return "https://yasudajs.github.io/udc2026sakamonquest/";
}

function initShareSection() {
  const qrWrap = document.getElementById("title-qr-code");
  if (qrWrap) {
    const svg = renderQrSvg(getShareUrl(), {
      label: "さかもんクエストのQRコード",
    });
    if (svg) {
      qrWrap.innerHTML = svg;
    } else {
      qrWrap.classList.add("hidden");
    }
  }
  const shareBtn = document.getElementById("btn-share-app");
  if (shareBtn && typeof navigator.share === "function") {
    shareBtn.classList.remove("hidden");
  }
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 権限や非HTTPS環境ではフォールバックへ進む
    }
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

function showShareFeedback(message) {
  const el = document.getElementById("share-feedback");
  if (!el) return;
  el.textContent = message;
  if (shareFeedbackTimer) {
    clearTimeout(shareFeedbackTimer);
  }
  shareFeedbackTimer = setTimeout(() => {
    el.textContent = "";
    shareFeedbackTimer = null;
  }, 2500);
}

function renderSafetyHtml(isFirstLaunch = false) {
  return `
    <div class="modal-header">
      <h2 class="modal-title">🛡️ あそびかたと <ruby>安全<rt>あんぜん</rt></ruby>のおやくそく</h2>
      ${isFirstLaunch ? "" : '<button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>'}
    </div>
    <p style="margin:0 0 8px;font-size:0.95rem;">
      長崎の 坂を めぐって「さかもん」と なかよしに なろう！<br>
      出かける まえに、4つの おやくそくを まもってね。
    </p>
    <ol class="safety-list">
      <li><ruby>歩<rt>ある</rt></ruby>きながら 画面を みない。さかもんに 出会ったら、<ruby>安全<rt>あんぜん</rt></ruby>な 場所で 止まって 遊ぼう。</li>
      <li>車や 自転車に 気をつける。坂道では 走らない。</li>
      <li>ひとりで 遠くへ 行かない。大人の 人と いっしょに、または 行く 場所を つたえてから 出かけよう。</li>
      <li><ruby>暗<rt>くら</rt></ruby>く なったら <ruby>冒険<rt>ぼうけん</rt></ruby>は おしまいに する。</li>
    </ol>
    <p style="font-size:0.85rem;color:#4b5563;margin:0 0 14px;">
      ※ おうちや 教室で 試したい ときは「おためしモード」で GPSなしでも 遊べるよ。<br>
      ※ データ: Code for Nagasaki「長崎の坂」（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener noreferrer" style="color:inherit;">CC BY 4.0</a>）をもとに作成
    </p>
    <button type="button" class="btn btn--primary btn--xl" data-act="ack-safety">
      わかった！
    </button>
    ${
      isFirstLaunch
        ? ""
        : `<button type="button" class="btn btn--ghost btn--lg" style="margin-top:10px;" data-act="ask-reset">
             🔄 クリアきろくを <ruby>初期化<rt>しょきか</rt></ruby>（リセット）
           </button>`
    }
  `;
}

function renderResetConfirmHtml() {
  const totalSamples = slopes.filter((s) => s.is_sample).length || 10;
  return `
    <div class="modal-header">
      <h2 class="modal-title">🔄 <ruby>初期化<rt>しょきか</rt></ruby>の かくにん</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="speech-box">
      クリアした 坂と あつめた カード・さかもんの きろくを すべて 消して、はじめから（0/${totalSamples}）に もどしますか？
    </div>
    <div class="stack-actions">
      <button type="button" class="btn btn--primary btn--xl" data-act="confirm-reset">
        はい、はじめからにする
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        やめる
      </button>
    </div>
  `;
}

function renderStartIntroHtml() {
  const sampleSlopes = slopes.filter((s) => s.is_sample);
  const total = sampleSlopes.length || 10;
  const cleared = sampleSlopes.filter((s) => appState.clearedIds.includes(s.id)).length;
  const remaining = Math.max(0, total - cleared);

  const nextSlope = sampleSlopes.find((s) => !appState.clearedIds.includes(s.id));
  const monsterId = nextSlope?.monster_id || "hoshimin";
  const monsterSvg = renderMonsterSvg(monsterId, "happy");

  let titleHtml = "";
  let statusHtml = "";
  let messageHtml = "";

  if (cleared === 0) {
    titleHtml = `さあ、<ruby>冒険<rt>ぼうけん</rt></ruby>に しゅっぱつ！`;
    statusHtml = `<div class="intro-badge">ぜんぶで ${total}<ruby>か所<rt>かしょ</rt></ruby>の <ruby>坂<rt>さか</rt></ruby>をめぐろう！</div>`;
    messageHtml = `<ruby>長崎<rt>ながさき</rt></ruby>の <ruby>坂<rt>さか</rt></ruby>を めぐって、${total}ぴきの「さかもん」を あつめよう！`;
  } else if (remaining > 0) {
    titleHtml = `<ruby>冒険<rt>ぼうけん</rt></ruby>の つづきへ しゅっぱつ！`;
    statusHtml = `<div class="intro-countdown">あと <strong>${remaining}</strong><ruby>か所<rt>かしょ</rt></ruby>！<span class="intro-progress">（クリア ${cleared}/${total}）</span></div>`;
    messageHtml = `<ruby>長崎<rt>ながさき</rt></ruby>の <ruby>坂<rt>さか</rt></ruby>を めぐって、のこりの「さかもん」を さがしに いこう！`;
  } else {
    titleHtml = `🏆 ぜんぶの さかもんを あつめたよ！`;
    statusHtml = `<div class="intro-badge intro-badge--complete">${total}/${total} コンプリート！</div>`;
    messageHtml = `すごい！ また <ruby>好<rt>す</rt></ruby>きな <ruby>坂<rt>さか</rt></ruby>を めぐって <ruby>何度<rt>なんど</rt></ruby>でも あそべるよ！`;
  }

  const hintHtml = appState.trialMode
    ? `🚶 <ruby>十字<rt>じゅうじ</rt></ruby>キーや オレンジの ピンを タップして、<ruby>坂<rt>さか</rt></ruby>を めぐろう！`
    : `📍 <ruby>坂<rt>さか</rt></ruby>の <ruby>近<rt>ちか</rt></ruby>くに <ruby>行<rt>い</rt></ruby>って、オレンジの ピンを タップしよう！`;

  return `
    <div class="intro-modal">
      <div class="intro-hero">${monsterSvg}</div>
      <h2 class="intro-title">${titleHtml}</h2>
      ${statusHtml}
      <p class="intro-message">${messageHtml}</p>
      <div class="intro-hint ${appState.trialMode ? "intro-hint--trial" : "intro-hint--gps"}">
        ${hintHtml}
      </div>
      <button type="button" class="btn btn--primary btn--xl" data-act="close-start-intro">
        🗺️ しゅっぱつする！
      </button>
    </div>
  `;
}

function handleStartEncounter(slopeId) {
  try {
    const slope = slopeById.get(slopeId);
    if (!slope || !slope.monster_id) {
      throw new Error("さかもんが 見つかりませんでした。");
    }
    closeSlopeSheet();
    openModal(renderEncounterHtml(slope));
  } catch (err) {
    openModal(renderErrorHtml(err?.message || "画面を ひらけませんでした。"));
  }
}

function handleOpenRule(slopeId) {
  try {
    const slope = slopeById.get(slopeId);
    if (!slope) throw new Error("坂が 見つかりませんでした。");
    openModal(renderRuleHtml(slope));
  } catch (err) {
    openModal(renderErrorHtml(err?.message || "ルール画面を ひらけませんでした。"));
  }
}

function handleStartGame(slopeId) {
  try {
    const slope = slopeById.get(slopeId);
    if (!slope) throw new Error("坂が 見つかりませんでした。");
    delete modalOverlay.dataset.closeOnBackdrop;
    modalOverlay.classList.remove("hidden");
    mountMinigame({
      container: modalContent,
      slope,
      onComplete: (completedSlope, extra) => {
        const isFirstClear = !appState.clearedIds.includes(completedSlope.id);
        if (isFirstClear) {
          appState.clearedIds.push(completedSlope.id);
          const sampleSlopes = slopes.filter((s) => s.is_sample);
          const totalSamples = sampleSlopes.length || 77;
          const clearedCount = sampleSlopes.filter((s) =>
            appState.clearedIds.includes(s.id)
          ).length;

          if (isComplete(appState.clearedIds, totalSamples) && !appState.completedAt) {
            appState.completedAt = new Date().toISOString();
          }
          saveState(appState);
          refreshMapStates();
          renderTitleRewards();

          if (clearedCount === totalSamples) {
            openModal(
              renderEndingModalHtml(appState, slopes, slopeById, {
                newlyCompleted: true,
                lastSlopeId: completedSlope.id,
              })
            );
            startEndingBgm();
            return;
          }
          if (MILESTONES.includes(clearedCount)) {
            const rankInfo = getRankInfo(clearedCount, totalSamples);
            const activeIds = getActiveCompanionIds(
              appState,
              slopeById,
              totalSamples
            );
            playMilestone();
            openModal(
              renderMilestoneModalHtml({
                milestone: clearedCount,
                rank: rankInfo.current,
                slope: completedSlope,
                monster: MONSTERS[completedSlope.monster_id],
                companionCount: activeIds.length,
              })
            );
            return;
          }
        }
        openModal(renderResultHtml(completedSlope, extra));
      },
    });
  } catch (err) {
    openModal(renderErrorHtml(err?.message || "ゲームを 始められませんでした。"));
  }
}

function handleAction(act, arg) {
  playTap();
  switch (act) {
    case "start-adventure":
      appState.trialMode = false;
      saveState(appState);
      syncControls();
      showScreen("map", { deferGps: true });
      openModal(renderStartIntroHtml());
      break;

    case "start-trial":
      appState.trialMode = true;
      saveState(appState);
      syncControls();
      showScreen("map", { deferGps: true });
      openModal(renderStartIntroHtml());
      break;

    case "close-start-intro":
      closeModal();
      startGpsWatch();
      break;

    case "go-title":
      closeSlopeSheet();
      closeModal();
      showScreen("title");
      break;

    case "toggle-trial":
      appState.trialMode = !appState.trialMode;
      saveState(appState);
      syncControls();
      if (!slopeSheet.classList.contains("hidden") && slopeSheetBody.dataset.slopeId) {
        openSlopeSheet(slopeSheetBody.dataset.slopeId);
      }
      break;

    case "toggle-mute":
      appState.muted = !appState.muted;
      saveState(appState);
      syncControls();
      break;

    case "set-map-type": {
      const nextType = arg === "photo" ? "photo" : "standard";
      if (appState.mapType !== nextType) {
        appState.mapType = nextType;
        saveState(appState);
        syncControls();
      }
      break;
    }

    case "open-safety":
      openModal(renderSafetyHtml(false));
      break;

    case "install-pwa":
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        deferredInstallPrompt.userChoice
          .catch(() => {})
          .finally(() => {
            deferredInstallPrompt = null;
            const installBtn = document.getElementById("btn-pwa-install");
            if (installBtn) installBtn.classList.add("hidden");
          });
      }
      break;

    case "ack-safety":
      appState.safetySeen = true;
      saveState(appState);
      closeModal();
      break;

    case "ask-reset":
      openModal(renderResetConfirmHtml());
      break;

    case "confirm-reset":
      resetCleared(appState);
      refreshMapStates();
      renderTitleMonstersPreview();
      renderTitleRewards();
      closeSlopeSheet();
      closeModal();
      break;

    case "close-sheet":
      closeSlopeSheet();
      break;

    case "close-modal":
      closeModal();
      break;

    case "focus-slope":
      focusSlopeOnMap(arg);
      openSlopeSheet(arg);
      break;

    case "locate-me":
      locateUserOnce((errMsg) => {
        if (errMsg) {
          openModal(renderErrorHtml(errMsg));
        }
      });
      break;

    case "walk-to-slope":
      closeSlopeSheet();
      walkToSlope(arg);
      break;

    case "enable-trial-and-play":
      appState.trialMode = true;
      saveState(appState);
      syncControls();
      handleStartEncounter(arg);
      break;

    case "start-encounter":
      handleStartEncounter(arg);
      break;

    case "open-rule":
      closeSlopeSheet();
      handleOpenRule(arg);
      break;

    case "start-game":
      handleStartGame(arg);
      break;

    case "open-card": {
      closeSlopeSheet();
      const s = slopeById.get(arg);
      if (s) openModal(renderStoryCardHtml(s, "kids"));
      break;
    }

    case "card-mode": {
      const [id, mode] = String(arg || "").split(":");
      const s = slopeById.get(id);
      if (s) openModal(renderStoryCardHtml(s, mode));
      break;
    }

    case "open-zukan":
      openZukanModal();
      break;

    case "open-rank":
      openModal(renderRankModalHtml(appState, slopes, slopeById));
      break;

    case "open-ending":
      openModal(
        renderEndingModalHtml(appState, slopes, slopeById, {
          newlyCompleted: false,
        })
      );
      startEndingBgm();
      break;

    case "open-certificate":
      openModal(renderCertificateModalHtml(appState, slopes, slopeById));
      renderCertificatePreview();
      break;

    case "cert-toggle-monster": {
      const current = getCertificateMonsterIds(appState, slopeById);
      appState.certificateMonsters = toggleMonsterSelection(current, arg, 4);
      saveState(appState);
      openModal(renderCertificateModalHtml(appState, slopes, slopeById));
      renderCertificatePreview();
      break;
    }

    case "download-certificate": {
      const canvas = document.getElementById("cert-canvas");
      downloadCertificatePng(canvas);
      break;
    }

    case "toggle-companion": {
      const totalSamples = slopes.filter((s) => s.is_sample).length || 77;
      if (!isComplete(appState.clearedIds, totalSamples)) break;
      const current = getActiveCompanionIds(appState, slopeById, totalSamples);
      appState.customCompanions = toggleMonsterSelection(current, arg, 4);
      saveState(appState);
      refreshMapStates();
      openZukanModal();
      break;
    }

    case "reset-companions":
      appState.customCompanions = null;
      saveState(appState);
      refreshMapStates();
      openZukanModal();
      break;

    case "zukan-tab":
      setZukanTab(arg);
      openZukanModal();
      break;

    case "zukan-sort":
      setZukanSort(arg);
      openZukanModal();
      break;

    case "zukan-locked":
      // 未開放カードはなにもしない（ヒント表示済み）
      break;

    case "zukan-pick-slope":
      closeModal();
      showScreen("map");
      focusSlopeOnMap(arg);
      openSlopeSheet(arg);
      break;

    case "copy-url": {
      copyTextToClipboard(getShareUrl()).then((ok) => {
        showShareFeedback(ok ? "✅ URLをコピーしたよ！" : "コピーできなかったよ…");
      });
      break;
    }

    case "share-app": {
      if (typeof navigator.share !== "function") break;
      navigator
        .share({
          title: "さかもんクエスト 〜長崎の坂の大冒険〜",
          text: "歩いて、遊んで、知る。長崎の坂。全77坂のさかもんを集めよう！",
          url: getShareUrl(),
        })
        .catch((err) => {
          if (err && err.name === "AbortError") return;
          copyTextToClipboard(getShareUrl()).then((ok) => {
            if (ok) showShareFeedback("✅ URLをコピーしたよ！");
          });
        });
      break;
    }

    default:
      break;
  }
}

async function bootstrap() {
  syncControls();
  renderTitleMonstersPreview();
  initShareSection();

  // イベント委譲：全画面の data-act ボタンを単一ハンドラで処理（inline onclick 不使用）
  document.getElementById("app").addEventListener("click", (e) => {
    const target = e.target.closest("[data-act]");
    if (!target) return;
    const act = target.dataset.act;
    const arg = target.dataset.arg || "";
    handleAction(act, arg);
  });

  // 図鑑モーダルなど light-dismiss 対象では背景タップ／クリックや Esc キーで閉じる
  let pointerDownInsideContent = false;
  modalOverlay.addEventListener("pointerdown", (e) => {
    pointerDownInsideContent = e.target !== modalOverlay;
  });
  modalOverlay.addEventListener("click", (e) => {
    const startedInside = pointerDownInsideContent;
    pointerDownInsideContent = false;
    if (
      startedInside ||
      e.target !== modalOverlay ||
      modalOverlay.dataset.closeOnBackdrop !== "true"
    ) {
      return;
    }
    handleAction("close-modal", "");
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !modalOverlay.classList.contains("hidden") &&
      modalOverlay.dataset.closeOnBackdrop === "true"
    ) {
      handleAction("close-modal", "");
    }
  });

  modalContent.addEventListener("input", (e) => {
    const target = e.target;
    if (!target || target.id !== "cert-name-input") return;
    appState.playerName = target.value;
    saveState(appState);
    if (certDrawTimer) clearTimeout(certDrawTimer);
    certDrawTimer = setTimeout(() => {
      certDrawTimer = null;
      renderCertificatePreview();
    }, 150);
  });

  try {
    const res = await fetch("./data/slopes.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    slopes = await res.json();
    slopeById = new Map(slopes.map((s) => [s.id, s]));
    renderTitleRewards();
  } catch (err) {
    openModal(
      renderErrorHtml(
        `坂データの 読み込みに 失敗したよ。（${err?.message || "ネットワークエラー"}）`
      )
    );
    return;
  }

  if (!appState.safetySeen) {
    openModal(renderSafetyHtml(true));
  }

  // PWA Service Worker 登録 & インストールボタン制御
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  const installBtn = document.getElementById("btn-pwa-install");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtn) installBtn.classList.remove("hidden");
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (installBtn) installBtn.classList.add("hidden");
  });
}

bootstrap();
