import { MONSTERS, renderMonsterSvg } from "./monsters.js";

export const MILESTONES = [10, 25, 50, 77];

export const RANKS = [
  {
    min: 0,
    id: "apprentice",
    icon: "🥾",
    label: "さか道みならい",
    labelHtml: 'さか<ruby>道<rt>みち</rt></ruby>みならい',
    isMaster: false,
  },
  {
    min: 10,
    id: "hunter",
    icon: "🌟",
    label: "さかもんハンター",
    labelHtml: "さかもんハンター",
    isMaster: false,
  },
  {
    min: 25,
    id: "explorer",
    icon: "🧭",
    label: "ながさき坂たんけんか",
    labelHtml: 'ながさき<ruby>坂<rt>さか</rt></ruby>たんけんか',
    isMaster: false,
  },
  {
    min: 50,
    id: "professor",
    icon: "🎓",
    label: "ながさき坂はかせ",
    labelHtml: 'ながさき<ruby>坂<rt>さか</rt></ruby>はかせ',
    isMaster: false,
  },
  {
    min: 77,
    id: "master",
    icon: "👑",
    label: "でんせつの坂マスター",
    labelHtml: 'でんせつの<ruby>坂<rt>さか</rt></ruby>マスター',
    isMaster: true,
  },
];

function escapeAttr(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function getRankInfo(clearedCount, totalSlopes = 77) {
  let current = RANKS[0];
  let next = null;
  for (let i = 0; i < RANKS.length; i++) {
    const r = RANKS[i];
    const threshold = r.min === 77 ? totalSlopes : r.min;
    if (clearedCount >= threshold) {
      current = r;
      next = RANKS[i + 1] || null;
    }
  }
  const nextThreshold = next ? (next.min === 77 ? totalSlopes : next.min) : null;
  const remainingToNext =
    nextThreshold !== null ? Math.max(0, nextThreshold - clearedCount) : 0;

  return {
    current,
    next,
    nextThreshold,
    remainingToNext,
    clearedCount,
    totalSlopes,
  };
}

export function isComplete(clearedIds, totalSlopes = 77) {
  return Array.isArray(clearedIds) && clearedIds.length >= totalSlopes;
}

export function getMilestoneCompanions(clearedIds, slopeById) {
  if (!Array.isArray(clearedIds) || !slopeById) return [];
  const result = [];
  for (const m of MILESTONES) {
    const idx = m - 1;
    if (clearedIds.length < m) break;
    const slopeId = clearedIds[idx];
    const slope = slopeById.get(slopeId);
    if (!slope || !slope.monster_id || !MONSTERS[slope.monster_id]) continue;
    result.push({
      milestone: m,
      slopeId: slope.id,
      slopeName: slope.name,
      slopeFurigana: slope.furigana,
      monsterId: slope.monster_id,
    });
  }
  return result;
}

export function getActiveCompanionIds(state, slopeById, totalSlopes = 77) {
  const clearedIds = state?.clearedIds || [];
  if (
    isComplete(clearedIds, totalSlopes) &&
    Array.isArray(state?.customCompanions) &&
    state.customCompanions.length > 0
  ) {
    const valid = state.customCompanions
      .filter((id) => Boolean(MONSTERS[id]))
      .slice(0, 4);
    if (valid.length > 0) return valid;
  }
  return getMilestoneCompanions(clearedIds, slopeById).map((c) => c.monsterId);
}

export function getTotalLengthKmText(slopes) {
  if (!Array.isArray(slopes) || slopes.length === 0) return "約12.5km";
  const totalM = slopes.reduce((sum, s) => sum + (Number(s.length_m) || 0), 0);
  const km = (totalM / 1000).toFixed(1);
  return `約${km}km`;
}

export function formatCompletedDate(isoStr) {
  const d = isoStr ? new Date(isoStr) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
  }
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function renderRankModalHtml(state, slopes, slopeById) {
  const sampleSlopes = slopes.filter((s) => s.is_sample);
  const totalSlopes = sampleSlopes.length || 77;
  const clearedCount = sampleSlopes.filter((s) =>
    state.clearedIds.includes(s.id)
  ).length;
  const info = getRankInfo(clearedCount, totalSlopes);
  const complete = isComplete(state.clearedIds, totalSlopes);
  const milestoneComps = getMilestoneCompanions(state.clearedIds, slopeById);
  const activeIds = getActiveCompanionIds(state, slopeById, totalSlopes);
  const compByMilestone = new Map(milestoneComps.map((c) => [c.milestone, c]));

  const nextHtml = info.next
    ? `<div class="rank-next-box">
         つぎの しょうごう「<strong>${info.next.icon} ${info.next.labelHtml}</strong>」まで
         あと <strong>${info.remainingToNext}</strong><ruby>か所<rt>かしょ</rt></ruby>！
       </div>`
    : `<div class="rank-next-box rank-next-box--master">
         👑 ぜんぶの <ruby>坂<rt>さか</rt></ruby>を せいはした <strong>でんせつの坂マスター</strong>！
       </div>`;

  const slotsHtml = MILESTONES.map((m) => {
    const c = compByMilestone.get(m);
    if (c && MONSTERS[c.monsterId]) {
      const mon = MONSTERS[c.monsterId];
      return `
        <div class="milestone-slot milestone-slot--unlocked">
          <div class="milestone-slot-tag">${m}ばんめ</div>
          <div class="milestone-slot-svg">${renderMonsterSvg(mon.id, "happy")}</div>
          <div class="milestone-slot-name">${mon.name}</div>
          <div class="milestone-slot-slope">${c.slopeName}</div>
        </div>`;
    }
    return `
      <div class="milestone-slot">
        <div class="milestone-slot-tag">${m}ばんめ</div>
        <div class="milestone-slot-q">？</div>
        <div class="milestone-slot-name">みかいほう</div>
        <div class="milestone-slot-slope">あと${Math.max(0, m - clearedCount)}か所</div>
      </div>`;
  }).join("");

  const activeHtml =
    activeIds.length > 0
      ? `<div class="rank-active-row">
           ${activeIds
             .map((id) => {
               const m = MONSTERS[id];
               return m
                 ? `<div class="rank-active-chip">
                      ${renderMonsterSvg(m.id, "happy")}
                      <span>${m.name}</span>
                    </div>`
                 : "";
             })
             .join("")}
         </div>`
      : `<p class="rank-empty-note">10ばんめの 坂を クリアすると、その坂の さかもんが あいぼうになって ついてくるよ！</p>`;

  const masterActionsHtml = complete
    ? `<div class="stack-actions" style="margin-top:14px;">
         <button type="button" class="btn btn--primary btn--lg" data-act="open-ending">
           🎉 エンディングを もういちど みる
         </button>
         <button type="button" class="btn btn--green btn--lg" data-act="open-certificate">
           📜 ながさき<ruby>坂<rt>さか</rt></ruby>マスター<ruby>認定<rt>にんてい</rt></ruby>しょう
         </button>
         <button type="button" class="btn btn--ghost btn--lg" data-act="zukan-tab" data-arg="monsters">
           🐾 <ruby>図鑑<rt>ずかん</rt></ruby>で あいぼうを えらぶ
         </button>
       </div>`
    : "";

  return `
    <div class="modal-header">
      <h2 class="modal-title">🏅 しょうごう と あいぼう</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>

    <div class="rank-hero ${info.current.isMaster ? "rank-hero--master" : ""}">
      <div class="rank-hero-icon">${info.current.icon}</div>
      <div class="rank-hero-label">${info.current.labelHtml}</div>
      <div class="rank-hero-count">クリア：<strong>${clearedCount}</strong> / ${totalSlopes} 坂</div>
    </div>

    ${nextHtml}

    <h3 class="rank-section-title">🐾 いま いっしょに あるく あいぼう</h3>
    ${activeHtml}

    <h3 class="rank-section-title">🎖️ 記念（きねん）さかもん（10・25・50・77ばんめ）</h3>
    <div class="milestone-slots-grid">
      ${slotsHtml}
    </div>

    ${masterActionsHtml}

    <div class="stack-actions" style="margin-top:12px;">
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        ちずに もどる
      </button>
    </div>
  `;
}

export function renderMilestoneModalHtml({
  milestone,
  rank,
  slope,
  monster,
  companionCount,
}) {
  return `
    <div class="milestone-modal">
      <div class="modal-header">
        <h2 class="modal-title">🎊 しょうごう ランクアップ！</h2>
        <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
      </div>

      <div class="milestone-banner">
        <div class="milestone-count-pill">${milestone}ばんめの <ruby>坂<rt>さか</rt></ruby>クリア！</div>
        <div class="milestone-rank-badge">${rank.icon} ${rank.labelHtml}</div>
      </div>

      <div class="monster-stage" style="background:${monster.themeBg};">
        ${renderMonsterSvg(monster.id, "happy")}
        <div style="font-size:1.2rem;font-weight:800;color:${monster.themeColor};margin-top:6px;">
          ${monster.fullNameHtml} が あいぼうに なった！
        </div>
        <div style="font-size:0.88rem;color:#4b5563;">
          <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
        </div>
      </div>

      <div class="speech-box">
        「きみと いっしょに 長崎の 坂を ぼうけんするよ！」<br>
        <span style="font-size:0.9rem;color:#0369a1;">
          🐾 ちずで ぼうけんしゃの うしろを <strong>${companionCount}たい</strong>の さかもんが ついてくるように なったよ！
        </span>
      </div>

      <div class="stack-actions">
        <button type="button" class="btn btn--green btn--xl" data-act="open-card" data-arg="${slope.id}">
          📜 <ruby>坂<rt>さか</rt></ruby>の <ruby>物語<rt>ものがたり</rt></ruby>カードを よむ
        </button>
        <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
          ちずに もどる
        </button>
      </div>
    </div>
  `;
}

export function renderEndingModalHtml(
  state,
  slopes,
  slopeById,
  { newlyCompleted = false, lastSlopeId = null } = {}
) {
  const sampleSlopes = slopes.filter((s) => s.is_sample);
  const totalSlopes = sampleSlopes.length || 77;
  const totalKmText = getTotalLengthKmText(slopes);
  const milestoneComps = getMilestoneCompanions(state.clearedIds, slopeById);
  const sortedSlopes = [...sampleSlopes].sort(
    (a, b) => (a.map_number || 999) - (b.map_number || 999)
  );

  const confettiColors = [
    "#f97316",
    "#eab308",
    "#22c55e",
    "#3b82f6",
    "#ec4899",
    "#a855f7",
  ];
  const confettiHtml = Array.from({ length: 24 }, (_, i) => {
    const left = (i * 4.2) % 100;
    const delay = ((i * 0.17) % 2.4).toFixed(2);
    const dur = (2.2 + ((i * 0.23) % 1.4)).toFixed(2);
    const color = confettiColors[i % confettiColors.length];
    return `<span class="confetti-piece" style="left:${left}%;background:${color};animation-delay:${delay}s;animation-duration:${dur}s;"></span>`;
  }).join("");

  const compHtml = milestoneComps
    .map((c) => {
      const m = MONSTERS[c.monsterId];
      if (!m) return "";
      return `
        <div class="ending-comp-card">
          <div class="ending-comp-tag">${c.milestone}ばんめ</div>
          ${renderMonsterSvg(m.id, "happy")}
          <div class="ending-comp-name">${m.name}</div>
        </div>`;
    })
    .join("");

  const paradeHtml = sortedSlopes
    .map((s, idx) => {
      const m = MONSTERS[s.monster_id];
      if (!m) return "";
      const delay = ((idx % 12) * 0.08).toFixed(2);
      return `<span class="parade-item" style="animation-delay:${delay}s;" title="${m.name}">${renderMonsterSvg(m.id, "happy")}</span>`;
    })
    .join("");

  return `
    <div class="ending-modal">
      <div class="confetti-wrap" aria-hidden="true">${confettiHtml}</div>

      <div class="modal-header" style="position:relative;z-index:2;">
        <h2 class="modal-title">👑 ぜんぶの さかもん コンプリート！</h2>
        <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
      </div>

      <div class="ending-hero">
        <div class="ending-crown">👑</div>
        <div class="ending-rank-title">でんせつの <ruby>坂<rt>さか</rt></ruby>マスター</div>
        <p class="ending-lead">
          ${
            newlyCompleted
              ? `おめでとう！！ ついに <strong>${totalSlopes}たい</strong> すべての さかもんと ともだちに なったよ！`
              : `<strong>${totalSlopes}たい</strong> すべての さかもんと ともだちに なった きみの だいぼうけん！`
          }
        </p>
      </div>

      <div class="ending-stats">
        <div class="ending-stat">
          <span class="ending-stat-num">${totalSlopes}</span>
          <span class="ending-stat-lbl">せいはした坂</span>
        </div>
        <div class="ending-stat">
          <span class="ending-stat-num">${totalKmText}</span>
          <span class="ending-stat-lbl">ぜんぶの長さ</span>
        </div>
        <div class="ending-stat">
          <span class="ending-stat-num">4たい</span>
          <span class="ending-stat-lbl">記念あいぼう</span>
        </div>
      </div>

      <div class="ending-section">
        <h3 class="ending-section-title">🐾 きみの 旅の 記念あいぼう（10・25・50・77ばんめ）</h3>
        <div class="ending-comp-grid">${compHtml}</div>
      </div>

      <div class="ending-section">
        <h3 class="ending-section-title">🎉 77さかもん だいしゅうごうパレード！</h3>
        <div class="parade-wrap">${paradeHtml}</div>
      </div>

      <div class="ending-unlocks">
        <div>✨ <strong>マスターとくてん かいほう！</strong></div>
        <ul>
          <li>👑 ちずの ぼうけんしゃに <strong>おうかん</strong> が ついたよ！</li>
          <li>🐾 図鑑で <strong>すきな さかもん（最大4たい）</strong> を あいぼうに できるよ！</li>
          <li>📜 なまえ入り <strong>認定しょう（画像）</strong> が つくれるよ！</li>
        </ul>
      </div>

      <div class="stack-actions">
        <button type="button" class="btn btn--green btn--xl" data-act="open-certificate">
          📜 <ruby>認定<rt>にんてい</rt></ruby>しょうを つくる（PNGほぞん）
        </button>
        ${
          lastSlopeId
            ? `<button type="button" class="btn btn--primary btn--lg" data-act="open-card" data-arg="${lastSlopeId}">
                 📖 さいごの <ruby>坂<rt>さか</rt></ruby>の <ruby>物語<rt>ものがたり</rt></ruby>カードを よむ
               </button>`
            : ""
        }
        <button type="button" class="btn btn--ghost btn--lg" data-act="zukan-tab" data-arg="monsters">
          🐾 <ruby>図鑑<rt>ずかん</rt></ruby>で あいぼうを えらぶ
        </button>
        <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
          ちずに もどる
        </button>
      </div>
    </div>
  `;
}

export function getCertificateMonsterIds(state, slopeById) {
  if (
    Array.isArray(state?.certificateMonsters) &&
    state.certificateMonsters.length > 0
  ) {
    const valid = state.certificateMonsters
      .filter((id) => Boolean(MONSTERS[id]))
      .slice(0, 4);
    if (valid.length > 0) return valid;
  }
  const active = getActiveCompanionIds(state, slopeById);
  if (active.length > 0) return active.slice(0, 4);
  return ["hoshimin", "idoido", "marumaru", "ryuryu"];
}

export function renderCertificateModalHtml(state, slopes, slopeById) {
  const sampleSlopes = slopes.filter((s) => s.is_sample);
  const sortedSlopes = [...sampleSlopes].sort(
    (a, b) => (a.map_number || 999) - (b.map_number || 999)
  );
  const selectedIds = getCertificateMonsterIds(state, slopeById);
  const selectedSet = new Set(selectedIds);

  const pickerHtml = sortedSlopes
    .map((s) => {
      const m = MONSTERS[s.monster_id];
      if (!m) return "";
      const isSelected = selectedSet.has(m.id);
      return `
        <button type="button" class="cert-pick-btn ${isSelected ? "cert-pick-btn--selected" : ""}"
          data-act="cert-toggle-monster" data-arg="${m.id}" title="${m.name}">
          ${renderMonsterSvg(m.id, "happy")}
          <span>${m.name}</span>
        </button>`;
    })
    .join("");

  return `
    <div class="modal-header">
      <h2 class="modal-title">📜 ながさき<ruby>坂<rt>さか</rt></ruby>マスター <ruby>認定<rt>にんてい</rt></ruby>しょう</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>

    <div class="cert-form">
      <label class="cert-label" for="cert-name-input">
        なまえ・ニックネーム（<ruby>端末<rt>たんまつ</rt></ruby>の中だけに ほぞんされます）
      </label>
      <input id="cert-name-input" class="cert-input" type="text" maxlength="18"
        placeholder="例：さかもんたろう" value="${escapeAttr(state.playerName || "")}" />
    </div>

    <div class="cert-canvas-wrap">
      <canvas id="cert-canvas" class="cert-canvas" width="1200" height="848"></canvas>
    </div>

    <div class="cert-picker-section">
      <div class="cert-picker-head">
        <span>のせる さかもん（1〜4たい / いま ${selectedIds.length}たい）</span>
      </div>
      <div class="cert-picker-grid">
        ${pickerHtml}
      </div>
    </div>

    <div class="stack-actions" style="margin-top:14px;">
      <button type="button" class="btn btn--green btn--xl" data-act="download-certificate">
        💾 <ruby>画像<rt>がぞう</rt></ruby>（PNG）を ほぞんする
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="open-ending">
        🎉 エンディングに もどる
      </button>
    </div>
  `;
}

function loadSvgAsImage(svgText) {
  return new Promise((resolve) => {
    const normalized = svgText
      .trim()
      .replace(
        /^<svg\b/,
        '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"'
      );
    const blob = new Blob([normalized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function drawCertificateCanvas(
  canvas,
  { playerName, completedAt, monsterIds, totalSlopes, totalLengthKmText }
) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const fontStack =
    '"Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Yu Gothic UI", "Meiryo", sans-serif';

  // 背景グラデーション
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#fffdf5");
  bgGrad.addColorStop(1, "#fef3c7");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 外枠（金色二重枠）
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 14;
  drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 28);
  ctx.stroke();

  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 20);
  ctx.stroke();

  // 四隅の飾り星
  ctx.fillStyle = "#f59e0b";
  ctx.font = `700 32px ${fontStack}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✦", 76, 76);
  ctx.fillText("✦", W - 76, 76);
  ctx.fillText("✦", 76, H - 76);
  ctx.fillText("✦", W - 76, H - 76);

  // 王冠＋リボンタイトル
  ctx.fillStyle = "#ea580c";
  ctx.font = `900 46px ${fontStack}`;
  ctx.fillText("👑 ながさき坂マスター 認定しょう", W / 2, 118);

  // サブタイトル
  ctx.fillStyle = "#92400e";
  ctx.font = `700 22px ${fontStack}`;
  ctx.fillText("さかもんクエスト 〜長崎の坂の大冒険〜", W / 2, 166);

  // 名前欄
  const displayName = (playerName || "").trim() || "ぼうけんしゃ";
  ctx.fillStyle = "#1f2937";
  ctx.font = `900 50px ${fontStack}`;
  ctx.fillText(`${displayName} どの`, W / 2, 246);

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, 282);
  ctx.lineTo(W / 2 + 260, 282);
  ctx.stroke();

  // 表彰文
  ctx.fillStyle = "#374151";
  ctx.font = `700 28px ${fontStack}`;
  ctx.fillText(
    `あなたは 長崎の 全${totalSlopes}か所の 坂（${totalLengthKmText}）を めぐり、`,
    W / 2,
    338
  );
  ctx.fillText(
    `${totalSlopes}たい すべての「さかもん」と ともだちに なりました！`,
    W / 2,
    382
  );
  ctx.fillStyle = "#b45309";
  ctx.font = `800 26px ${fontStack}`;
  ctx.fillText(
    "ここに「でんせつの 坂マスター」として たたえます。",
    W / 2,
    430
  );

  // お気に入りさかもん（最大4体）
  const ids = (monsterIds || []).filter((id) => Boolean(MONSTERS[id])).slice(0, 4);
  const count = ids.length;
  if (count > 0) {
    const imgs = await Promise.all(
      ids.map((id) => loadSvgAsImage(renderMonsterSvg(id, "happy")))
    );
    const cardW = 190;
    const cardH = 210;
    const gap = 28;
    const totalW = count * cardW + (count - 1) * gap;
    const startX = (W - totalW) / 2;
    const cardY = 474;

    ids.forEach((id, i) => {
      const m = MONSTERS[id];
      const cx = startX + i * (cardW + gap);

      ctx.fillStyle = "#ffffff";
      drawRoundedRect(ctx, cx, cardY, cardW, cardH, 22);
      ctx.fill();
      ctx.strokeStyle = "#fcd34d";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = m.themeBg || "#fff7ed";
      drawRoundedRect(ctx, cx + 14, cardY + 14, cardW - 28, 134, 16);
      ctx.fill();

      const img = imgs[i];
      if (img) {
        ctx.drawImage(img, cx + (cardW - 122) / 2, cardY + 20, 122, 122);
      }

      ctx.fillStyle = "#1f2937";
      ctx.font = `800 20px ${fontStack}`;
      ctx.fillText(m.name, cx + cardW / 2, cardY + 178);
    });
  }

  // 日付・発行元
  ctx.fillStyle = "#4b5563";
  ctx.font = `700 24px ${fontStack}`;
  ctx.textAlign = "left";
  ctx.fillText(`にんてい日：${formatCompletedDate(completedAt)}`, 96, 756);

  ctx.textAlign = "right";
  ctx.fillStyle = "#92400e";
  ctx.fillText("さかもんクエスト じっこういいんかい", W - 180, 756);

  // マスター印（スタンプ風）
  ctx.save();
  ctx.translate(W - 118, 742);
  ctx.rotate(-0.12);
  ctx.strokeStyle = "#dc2626";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(220, 38, 38, 0.08)";
  ctx.fill();
  ctx.fillStyle = "#dc2626";
  ctx.textAlign = "center";
  ctx.font = `900 18px ${fontStack}`;
  ctx.fillText("坂ﾏｽﾀｰ", 0, -7);
  ctx.fillText("公認", 0, 15);
  ctx.restore();
}

export function downloadCertificatePng(canvas) {
  if (!canvas) return false;
  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = "sakamon-master-certificate.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
