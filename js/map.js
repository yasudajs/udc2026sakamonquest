import { MONSTERS, renderMonsterSvg } from "./monsters.js";

let leafletMap = null;
let watchId = null;
let playerMarker = null;
let allSlopes = [];
let getAppState = null;
let onSelectSlope = null;
let onNearbySample = null;

const slopeLayers = new Map(); // id -> { polylines: [], marker: L.Marker|null }

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function minDistanceToSlope(slope, lat, lng) {
  let min = haversineMeters(lat, lng, slope.point.lat, slope.point.lng);
  if (Array.isArray(slope.route)) {
    for (const [rlat, rlng] of slope.route) {
      const d = haversineMeters(lat, lng, rlat, rlng);
      if (d < min) min = d;
    }
  }
  return min;
}

export function initMap({ slopes, getState, onSlopeClick, onGpsMatch }) {
  allSlopes = slopes;
  getAppState = getState;
  onSelectSlope = onSlopeClick;
  onNearbySample = onGpsMatch;

  if (leafletMap) {
    leafletMap.invalidateSize();
    refreshMapStates();
    return;
  }

  leafletMap = L.map("map", {
    center: [32.7505, 129.8755],
    zoom: 15,
    zoomControl: true,
  });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | データ: Code for Nagasaki（長崎の坂）',
    maxZoom: 19,
  }).addTo(leafletMap);

  // 非サンプル坂を先に描画（青・細い）
  const nonSamples = allSlopes.filter((s) => !s.is_sample);
  const samples = allSlopes.filter((s) => s.is_sample);

  for (const slope of nonSamples) {
    addSlopeToMap(slope);
  }
  for (const slope of samples) {
    addSlopeToMap(slope);
  }

  renderCourseList();
  refreshMapStates();
}

function makeMarkerIcon(slope, isCleared) {
  const cls = isCleared ? "sakamon-marker sakamon-marker--green" : "sakamon-marker sakamon-marker--orange";
  const label = isCleared ? `✓${slope.course_order}` : `${slope.course_order}`;
  return L.divIcon({
    className: "",
    html: `<div class="${cls}">${label}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function makeBlueMarkerIcon(slope) {
  return L.divIcon({
    className: "",
    html: `<div class="sakamon-marker sakamon-marker--blue">${slope.map_number}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

function tooltipHtml(slope, isCleared) {
  if (!slope.is_sample) {
    return `<strong>${slope.map_number}. ${slope.name}</strong>（${slope.furigana}）<br>じゅんび中`;
  }
  const status = isCleared ? "✓ クリア済み" : "まだクリアしてない";
  return `<strong>${slope.course_order}. ${slope.name}</strong><br>${status}`;
}

function addSlopeToMap(slope) {
  const routes = [slope.route];
  if (Array.isArray(slope.extra_routes)) {
    routes.push(...slope.extra_routes);
  }

  const polylines = [];
  for (const r of routes) {
    if (!Array.isArray(r) || r.length === 0) continue;
    const line = L.polyline(r, {
      color: slope.is_sample ? "#f97316" : "#3b82f6",
      weight: slope.is_sample ? 7 : 3.5,
      opacity: slope.is_sample ? 0.92 : 0.65,
    }).addTo(leafletMap);

    line.on("click", () => onSelectSlope(slope.id));
    line.bindTooltip(tooltipHtml(slope, false), { sticky: true });
    polylines.push(line);
  }

  const marker = L.marker([slope.point.lat, slope.point.lng], {
    icon: slope.is_sample ? makeMarkerIcon(slope, false) : makeBlueMarkerIcon(slope),
    zIndexOffset: slope.is_sample ? 200 : 50,
  }).addTo(leafletMap);
  marker.on("click", () => onSelectSlope(slope.id));
  marker.bindTooltip(tooltipHtml(slope, false), { direction: "top", offset: [0, -14] });

  slopeLayers.set(slope.id, { polylines, marker });
}

export function refreshMapStates() {
  if (!getAppState) return;
  const state = getAppState();
  const clearedSet = new Set(state.clearedIds);

  for (const slope of allSlopes) {
    const entry = slopeLayers.get(slope.id);
    if (!entry) continue;
    if (!slope.is_sample) continue;

    const isCleared = clearedSet.has(slope.id);
    const color = isCleared ? "#16a34a" : "#f97316";

    for (const line of entry.polylines) {
      line.setStyle({ color });
      line.setTooltipContent(tooltipHtml(slope, isCleared));
    }
    if (entry.marker) {
      entry.marker.setIcon(makeMarkerIcon(slope, isCleared));
      entry.marker.setTooltipContent(tooltipHtml(slope, isCleared));
    }
  }

  const countEl = document.getElementById("clear-count");
  if (countEl) {
    const sampleCleared = allSlopes.filter((s) => s.is_sample && clearedSet.has(s.id)).length;
    countEl.textContent = `${sampleCleared}/5`;
  }

  renderCourseList();
}

export function renderCourseList() {
  const container = document.getElementById("course-list");
  if (!container || !getAppState) return;
  const clearedSet = new Set(getAppState().clearedIds);
  const samples = allSlopes
    .filter((s) => s.is_sample)
    .sort((a, b) => a.course_order - b.course_order);

  container.innerHTML = samples
    .map((s) => {
      const isCleared = clearedSet.has(s.id);
      return `
        <button type="button" class="course-chip ${isCleared ? "course-chip--cleared" : ""}"
          data-act="focus-slope" data-arg="${s.id}">
          <span class="course-num ${isCleared ? "course-num--cleared" : ""}">${s.course_order}</span>
          <span>${s.name}${isCleared ? " ✓" : ""}</span>
        </button>`;
    })
    .join("");
}

export function focusSlopeOnMap(slopeId) {
  const slope = allSlopes.find((s) => s.id === slopeId);
  if (!slope || !leafletMap) return;
  leafletMap.setView([slope.point.lat, slope.point.lng], 17, { animate: true });
}

export function invalidateMapSize() {
  if (leafletMap) {
    setTimeout(() => leafletMap.invalidateSize(), 60);
  }
}

export function startGpsWatch() {
  if (!("geolocation" in navigator)) return;
  if (watchId !== null) return;

  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      handlePosition(pos.coords.latitude, pos.coords.longitude);
    },
    () => {
      // 位置情報が拒否された場合などは静かに無視（おためしモードで遊べる）
    },
    { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
  );
}

export function locateUserOnce(onFeedback) {
  if (!("geolocation" in navigator)) {
    onFeedback("この 端末では GPSが つかえないみたい。おためしモードで 遊べるよ！");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      handlePosition(latitude, longitude);
      if (leafletMap) {
        leafletMap.setView([latitude, longitude], 17, { animate: true });
      }
      onFeedback(null);
    },
    () => {
      onFeedback("現在地を とれなかったよ。場所の 許可を 確認するか、おためしモードを つかってね。");
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

function handlePosition(lat, lng) {
  if (!leafletMap) return;
  if (!playerMarker) {
    playerMarker = L.circleMarker([lat, lng], {
      radius: 9,
      color: "#ffffff",
      weight: 3,
      fillColor: "#0284c7",
      fillOpacity: 1,
    }).addTo(leafletMap);
  } else {
    playerMarker.setLatLng([lat, lng]);
  }

  const samples = allSlopes.filter((s) => s.is_sample);
  let nearest = null;
  let nearestDist = Infinity;
  for (const s of samples) {
    const d = minDistanceToSlope(s, lat, lng);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = s;
    }
  }

  if (nearest && nearestDist <= 50 && onNearbySample) {
    onNearbySample(nearest, Math.round(nearestDist));
  } else {
    const banner = document.getElementById("gps-banner");
    if (banner) banner.classList.add("hidden");
  }
}

export function renderSlopeDetailHtml(slope, state) {
  const cleared = state.clearedIds.includes(slope.id);
  const monster = slope.monster_id ? MONSTERS[slope.monster_id] : null;
  const diffColor =
    slope.difficulty === "やさしい"
      ? "pill--green"
      : slope.difficulty === "ふつう"
      ? "pill--orange"
      : "pill--blue";

  const angleLabel =
    typeof slope.angle_deg === "number"
      ? `${slope.angle_deg}度`
      : slope.angle_deg || "？";

  const statusPill = slope.is_sample
    ? cleared
      ? `<span class="pill pill--green">✓ クリア<ruby>済<rt>ず</rt></ruby>み</span>`
      : `<span class="pill pill--orange">まだクリアしてない</span>`
    : `<span class="pill pill--blue">じゅんび<ruby>中<rt>ちゅう</rt></ruby></span>`;

  const actionHtml = slope.is_sample
    ? state.trialMode
      ? `<button type="button" class="btn btn--primary btn--xl" data-act="start-encounter" data-arg="${slope.id}">
           <ruby>行<rt>い</rt></ruby>ったことにする（おためし）
         </button>`
      : `<p class="speech-box">
           この坂の 50m い内に 近づくと、さかもんに 出会えるよ！<br>
           （すぐ 遊びたい ときは 上の「GPS」を OFF に してね）
         </p>
         <button type="button" class="btn btn--trial btn--lg" data-act="enable-trial-and-play" data-arg="${slope.id}">
           おためしで さかもんに あう！
         </button>`
    : `<div class="speech-box">
         <strong>「さかもん・ゲームは じゅんび<ruby>中<rt>ちゅう</rt></ruby> だよ（これから やってくるよ）」</strong><br>
         <span style="font-size:0.9rem;color:#4b5563;">${slope.story || ""}</span>
       </div>`;

  return `
    <div class="sheet-header">
      <div>
        <h2 class="sheet-title">
          <span class="pill" style="vertical-align:middle;margin-right:4px;">#${slope.map_number}</span>
          <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
        </h2>
        ${slope.aliases.length > 0 ? `<div style="font-size:0.85rem;color:#6b7280;">別名: ${slope.aliases.join("、")}</div>` : ""}
      </div>
      <button type="button" class="close-x" data-act="close-sheet" aria-label="とじる">✕</button>
    </div>

    <div class="badges-row">
      ${statusPill}
      <span class="pill ${diffColor}"><ruby>難易度<rt>なんいど</rt></ruby>: ${slope.difficulty}</span>
      <span class="pill"><ruby>長<rt>なが</rt></ruby>さ: 約${slope.length_m}m</span>
      <span class="pill"><ruby>傾斜<rt>けいしゃ</rt></ruby>: ${angleLabel}</span>
      ${slope.place ? `<span class="pill">📍 ${slope.place}</span>` : ""}
    </div>

    ${
      monster
        ? `<div style="display:flex;align-items:center;gap:12px;background:${monster.themeBg};padding:10px 12px;border-radius:16px;margin-bottom:14px;">
             <div style="width:64px;height:64px;flex-shrink:0;">
               ${renderMonsterSvg(monster.id, cleared ? "happy" : "default")}
             </div>
             <div>
               <div style="font-weight:800;font-size:0.95rem;">さかもんの 気配が する！</div>
               <div style="font-size:0.88rem;color:#374151;">${cleared ? monster.fullNameHtml : "？？？"}</div>
             </div>
           </div>`
        : ""
    }

    ${actionHtml}
  `;
}
