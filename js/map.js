import { MONSTERS, renderMonsterSvg } from "./monsters.js";
import { getRankInfo, isComplete, getActiveCompanionIds } from "./rewards.js";

let leafletMap = null;
let baseLayers = null;
let activeMapType = "standard";
let watchId = null;
let playerMarker = null;
let lastGpsPos = null;
let gpsFacingLeft = false;
let selectedSlopeId = null;
let allSlopes = [];
let slopeById = new Map();
let getAppState = null;
let onSelectSlope = null;
let onNearbySample = null;
let lastCrownState = false;

const slopeLayers = new Map(); // id -> { polylines: [], marker: L.Marker|null }
let companionMarkers = []; // { id, marker }
let walkerTrail = [];
let gpsTrail = [];

// おためしモード用RPG歩行キャラ状態
const INITIAL_WALKER_POS = [32.7525, 129.8705]; // JR長崎駅（東口付近）からスタート
let walkerPos = [...INITIAL_WALKER_POS];
let walkerMarker = null;
let targetMarker = null;
let walkTarget = null; // [lat, lng] | null
let facingLeft = false;
let isMoving = false;
let rafId = null;
let lastFrameTime = 0;
let walkerControlsBound = false;
const heldDirs = new Set(); // "up" | "down" | "left" | "right"
const WALK_SPEED_MPS = 90; // おためしRPG用の街歩き速度（約90m/秒）

function hasMasterCrown() {
  if (!getAppState) return false;
  const state = getAppState();
  const sampleCount = allSlopes.filter((s) => s.is_sample).length || 77;
  return isComplete(state.clearedIds, sampleCount);
}

function renderWalkerSvg(hasCrown = false) {
  const crownSvg = hasCrown
    ? `<polygon points="21,11 25,2 30,8 33,0 36,8 41,2 45,11" fill="#facc15" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/>`
    : "";
  return `
    <svg viewBox="0 -6 64 70" aria-hidden="true">
      <ellipse cx="32" cy="57" rx="14" ry="4.5" fill="rgba(0,0,0,0.22)"/>
      <!-- リュック -->
      <rect x="13" y="29" width="11" height="17" rx="4" fill="#0284c7" stroke="#1e293b" stroke-width="2.5"/>
      <!-- あし -->
      <rect x="23" y="45" width="7" height="10" rx="3" fill="#334155"/>
      <rect x="34" y="45" width="7" height="10" rx="3" fill="#334155"/>
      <!-- からだ -->
      <rect x="21" y="29" width="22" height="19" rx="7" fill="#22c55e" stroke="#1e293b" stroke-width="2.5"/>
      <!-- かお -->
      <circle cx="33" cy="21" r="12" fill="#fde68a" stroke="#1e293b" stroke-width="2.5"/>
      <!-- ぼうし -->
      <path d="M20 18 C21 8, 45 8, 46 18 Z" fill="#f97316" stroke="#1e293b" stroke-width="2.5"/>
      <rect x="33" y="15" width="17" height="4.5" rx="2" fill="#ea580c" stroke="#1e293b" stroke-width="2"/>
      ${crownSvg}
      <!-- め・くち -->
      <circle cx="37" cy="22" r="2" fill="#1e293b"/>
      <path d="M34 26 Q37 28.5 40 26" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
}

function makeWalkerIcon() {
  const cls = ["walker-icon"];
  if (facingLeft) cls.push("walker-icon--left");
  if (isMoving) cls.push("walker-icon--moving");
  return L.divIcon({
    className: "",
    html: `<div class="${cls.join(" ")}">${renderWalkerSvg(hasMasterCrown())}</div>`,
    iconSize: [44, 48],
    iconAnchor: [22, 42],
  });
}

function makeGpsWalkerIcon() {
  const cls = ["walker-icon", "walker-icon--gps"];
  if (gpsFacingLeft) cls.push("walker-icon--left");
  return L.divIcon({
    className: "",
    html: `<div class="${cls.join(" ")}">${renderWalkerSvg(hasMasterCrown())}</div>`,
    iconSize: [44, 48],
    iconAnchor: [22, 42],
  });
}

function updateWalkerVisual() {
  if (!walkerMarker) return;
  walkerMarker.setLatLng(walkerPos);
  const el = walkerMarker.getElement();
  const inner = el ? el.querySelector(".walker-icon") : null;
  if (inner) {
    inner.classList.toggle("walker-icon--left", facingLeft);
    inner.classList.toggle("walker-icon--moving", isMoving);
  }
  updateCompanionPositions();
}

function recordTrailPoint(trail, pos) {
  if (!pos) return;
  if (trail.length === 0) {
    trail.unshift([pos[0], pos[1]]);
    return;
  }
  const d = haversineMeters(trail[0][0], trail[0][1], pos[0], pos[1]);
  if (d >= 2.5) {
    trail.unshift([pos[0], pos[1]]);
    if (trail.length > 220) trail.pop();
  }
}

function computeCompanionPositions(trail, headPos, count, flipLeft) {
  if (!leafletMap || count <= 0) return [];
  const headPt = leafletMap.latLngToLayerPoint(headPos);
  const pts = [headPt];
  for (const p of trail) {
    const lp = leafletMap.latLngToLayerPoint(p);
    const prev = pts[pts.length - 1];
    if (Math.hypot(lp.x - prev.x, lp.y - prev.y) >= 0.5) {
      pts.push(lp);
    }
  }

  let lastDir = { x: flipLeft ? 1 : -1, y: 0 };
  if (pts.length >= 2) {
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    const len = Math.hypot(dx, dy);
    if (len > 0.01) lastDir = { x: dx / len, y: dy / len };
  }

  const results = [];
  let segIdx = 0;
  let cursor = { x: pts[0].x, y: pts[0].y };

  for (let i = 0; i < count; i++) {
    const rx = i === 0 ? 30 : 25;
    const ryUp = i === 0 ? 38 : 28;
    const ryDown = i === 0 ? 30 : 26;

    // 現在の進行方向から必要クリアランスを計算
    let dir = lastDir;
    if (segIdx < pts.length - 1) {
      const dx = pts[segIdx + 1].x - cursor.x;
      const dy = pts[segIdx + 1].y - cursor.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.01) {
        dir = { x: dx / len, y: dy / len };
        lastDir = dir;
      }
    }
    const ry = dir.y < 0 ? ryUp : ryDown;
    let remaining = 1 / Math.hypot(dir.x / rx, dir.y / ry);

    while (segIdx < pts.length - 1) {
      const nextPt = pts[segIdx + 1];
      const dx = nextPt.x - cursor.x;
      const dy = nextPt.y - cursor.y;
      const segLen = Math.hypot(dx, dy);
      if (segLen >= remaining && segLen > 0.01) {
        const ux = dx / segLen;
        const uy = dy / segLen;
        lastDir = { x: ux, y: uy };
        cursor = { x: cursor.x + ux * remaining, y: cursor.y + uy * remaining };
        remaining = 0;
        break;
      }
      if (segLen > 0.01) {
        lastDir = { x: dx / segLen, y: dy / segLen };
      }
      remaining -= segLen;
      segIdx++;
      cursor = { x: nextPt.x, y: nextPt.y };
    }

    if (remaining > 0) {
      cursor = {
        x: cursor.x + lastDir.x * remaining,
        y: cursor.y + lastDir.y * remaining,
      };
    }

    const ll = leafletMap.layerPointToLatLng(L.point(cursor.x, cursor.y));
    results.push([ll.lat, ll.lng]);
  }

  return results;
}

function makeCompanionIcon(monsterId, moving, flipLeft) {
  const cls = ["companion-icon"];
  if (moving) cls.push("companion-icon--moving");
  if (flipLeft) cls.push("companion-icon--left");
  return L.divIcon({
    className: "",
    html: `<div class="${cls.join(" ")}">${renderMonsterSvg(monsterId, "happy")}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 28],
  });
}

function clearCompanionMarkers() {
  for (const entry of companionMarkers) {
    entry.marker.remove();
  }
  companionMarkers = [];
}

function syncCompanions() {
  if (!leafletMap || !getAppState) {
    clearCompanionMarkers();
    return;
  }
  const state = getAppState();
  const isTrial = Boolean(state.trialMode);
  const headPos = isTrial ? walkerPos : lastGpsPos;
  if (!headPos) {
    clearCompanionMarkers();
    return;
  }
  const sampleCount = allSlopes.filter((s) => s.is_sample).length || 77;
  const activeIds = getActiveCompanionIds(state, slopeById, sampleCount);
  if (activeIds.length === 0) {
    clearCompanionMarkers();
    return;
  }

  const sameList =
    companionMarkers.length === activeIds.length &&
    companionMarkers.every((c, idx) => c.id === activeIds[idx]);

  if (!sameList) {
    clearCompanionMarkers();
    const trail = isTrial ? walkerTrail : gpsTrail;
    const flip = isTrial ? facingLeft : gpsFacingLeft;
    const positions = computeCompanionPositions(trail, headPos, activeIds.length, flip);
    companionMarkers = activeIds.map((id, idx) => {
      const pos = positions[idx] || headPos;
      const zOffset = pos[0] < headPos[0] ? 305 + idx : 290 - idx;
      const marker = L.marker(pos, {
        icon: makeCompanionIcon(id, isTrial && isMoving, flip),
        zIndexOffset: zOffset,
        interactive: false,
      }).addTo(leafletMap);
      return { id, marker };
    });
  } else {
    updateCompanionPositions();
  }
}

function updateCompanionPositions() {
  if (!leafletMap || !getAppState || companionMarkers.length === 0) return;
  const state = getAppState();
  const isTrial = Boolean(state.trialMode);
  const headPos = isTrial ? walkerPos : lastGpsPos;
  if (!headPos) return;
  const trail = isTrial ? walkerTrail : gpsTrail;
  const flip = isTrial ? facingLeft : gpsFacingLeft;
  const moving = isTrial && isMoving;
  const positions = computeCompanionPositions(trail, headPos, companionMarkers.length, flip);

  companionMarkers.forEach((entry, idx) => {
    const pos = positions[idx] || headPos;
    entry.marker.setLatLng(pos);
    entry.marker.setZIndexOffset(pos[0] < headPos[0] ? 305 + idx : 290 - idx);
    const el = entry.marker.getElement();
    const inner = el ? el.querySelector(".companion-icon") : null;
    if (inner) {
      inner.classList.toggle("companion-icon--moving", moving);
      inner.classList.toggle("companion-icon--left", flip);
    }
  });
}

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

function getSlopeAnchor(slope) {
  if (Array.isArray(slope.route) && slope.route.length > 0) {
    if (slope.id === "NS201" || slope.id === "NS215" || slope.id === "NS216") {
      return slope.route[slope.route.length - 1];
    }
    const first = slope.route[0];
    const last = slope.route[slope.route.length - 1];
    const dFirst = haversineMeters(slope.point.lat, slope.point.lng, first[0], first[1]);
    const dLast = haversineMeters(slope.point.lat, slope.point.lng, last[0], last[1]);
    return dFirst <= dLast ? first : last;
  }
  return [slope.point.lat, slope.point.lng];
}

function minDistanceToSlope(slope, lat, lng) {
  if (Array.isArray(slope.route) && slope.route.length > 0) {
    let min = Infinity;
    for (const [rlat, rlng] of slope.route) {
      const d = haversineMeters(lat, lng, rlat, rlng);
      if (d < min) min = d;
    }
    return min;
  }
  return haversineMeters(lat, lng, slope.point.lat, slope.point.lng);
}

export function initMap({ slopes, getState, onSlopeClick, onGpsMatch }) {
  allSlopes = slopes;
  slopeById = new Map(slopes.map((s) => [s.id, s]));
  getAppState = getState;
  onSelectSlope = onSlopeClick;
  onNearbySample = onGpsMatch;

  if (leafletMap) {
    leafletMap.invalidateSize();
    refreshMapStates();
    return;
  }

  const isTrialInit = Boolean(getAppState && getAppState().trialMode);
  leafletMap = L.map("map", {
    center: isTrialInit ? walkerPos : [32.7505, 129.8755],
    zoom: isTrialInit ? 17 : 15,
    zoomControl: true,
  });

  baseLayers = {
    standard: L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | データ: Code for Nagasaki「長崎の坂」（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>）',
      maxZoom: 19,
    }),
    photo: L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg", {
      attribution:
        '&copy; <a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">国土地理院</a> | データ: Code for Nagasaki「長崎の坂」（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>）',
      maxNativeZoom: 18,
      maxZoom: 19,
    }),
  };

  const initialMapType =
    getAppState && getAppState().mapType === "photo" ? "photo" : activeMapType;
  setMapType(initialMapType);

  // 非サンプル坂を先に描画（青・細い）
  const nonSamples = allSlopes.filter((s) => !s.is_sample);
  const samples = allSlopes.filter((s) => s.is_sample);

  for (const slope of nonSamples) {
    addSlopeToMap(slope);
  }
  for (const slope of samples) {
    addSlopeToMap(slope);
  }

  // 地図タップで歩行移動（おためしモード時）
  leafletMap.on("click", (e) => {
    if (!getAppState || !getAppState().trialMode) return;
    startWalkTo(e.latlng.lat, e.latlng.lng);
  });

  leafletMap.on("zoomend", () => {
    updateCompanionPositions();
  });

  bindWalkerControls();
  refreshMapStates();
  setTrialWalkerActive(Boolean(getAppState && getAppState().trialMode));
}

function makeMarkerIcon(slope, isCleared) {
  const cls = isCleared ? "sakamon-marker sakamon-marker--green" : "sakamon-marker sakamon-marker--orange";
  const label = isCleared ? `✓${slope.map_number}` : `${slope.map_number}`;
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
  return `<strong>${slope.map_number}. ${slope.name}</strong><br>${status}`;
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

    line.on("click", (e) => {
      L.DomEvent.stopPropagation(e);
      onSelectSlope(slope.id);
    });
    line.bindTooltip(tooltipHtml(slope, false), { sticky: true });
    polylines.push(line);
  }

  const marker = L.marker(getSlopeAnchor(slope), {
    icon: slope.is_sample ? makeMarkerIcon(slope, false) : makeBlueMarkerIcon(slope),
    zIndexOffset: slope.is_sample ? 200 : 50,
  }).addTo(leafletMap);
  marker.on("click", (e) => {
    L.DomEvent.stopPropagation(e);
    onSelectSlope(slope.id);
  });
  marker.bindTooltip(tooltipHtml(slope, false), { direction: "top", offset: [0, -14] });

  slopeLayers.set(slope.id, { polylines, marker });
}

export function setMapType(type) {
  const next = type === "photo" ? "photo" : "standard";
  activeMapType = next;
  if (!leafletMap || !baseLayers) return;
  const other = next === "photo" ? "standard" : "photo";
  if (leafletMap.hasLayer(baseLayers[other])) {
    leafletMap.removeLayer(baseLayers[other]);
  }
  if (!leafletMap.hasLayer(baseLayers[next])) {
    baseLayers[next].addTo(leafletMap);
  }
  baseLayers[next].bringToBack();
}

export function setSelectedSlope(slopeId) {
  selectedSlopeId = slopeId || null;
  refreshMapStates();
}

export function refreshMapStates() {
  if (!getAppState) return;
  const state = getAppState();
  const clearedSet = new Set(state.clearedIds);

  for (const slope of allSlopes) {
    const entry = slopeLayers.get(slope.id);
    if (!entry) continue;

    const isCleared = clearedSet.has(slope.id);
    const isSelected = slope.id === selectedSlopeId;
    const baseColor = slope.is_sample
      ? isCleared
        ? "#16a34a"
        : "#f97316"
      : "#3b82f6";
    const color = isSelected ? "#ec4899" : baseColor;
    const weight = isSelected ? 10 : slope.is_sample ? 7 : 3.5;
    const opacity = isSelected ? 1 : slope.is_sample ? 0.92 : 0.65;

    for (const line of entry.polylines) {
      line.setStyle({ color, weight, opacity });
      if (isSelected) {
        line.bringToFront();
      }
      if (slope.is_sample) {
        line.setTooltipContent(tooltipHtml(slope, isCleared));
      }
    }
    if (slope.is_sample && entry.marker) {
      entry.marker.setIcon(makeMarkerIcon(slope, isCleared));
      entry.marker.setTooltipContent(tooltipHtml(slope, isCleared));
    }
  }

  const sampleSlopes = allSlopes.filter((s) => s.is_sample);
  const sampleCleared = sampleSlopes.filter((s) => clearedSet.has(s.id)).length;
  const totalSamples = sampleSlopes.length || 77;

  const countEl = document.getElementById("clear-count");
  if (countEl) {
    countEl.textContent = `${sampleCleared}/${totalSamples}`;
  }

  const rankBadgeEl = document.getElementById("map-rank-badge");
  if (rankBadgeEl) {
    const rankInfo = getRankInfo(sampleCleared, totalSamples);
    rankBadgeEl.innerHTML = `<span class="map-rank-icon">${rankInfo.current.icon}</span><span class="map-rank-text">${rankInfo.current.labelHtml}</span>`;
    rankBadgeEl.classList.toggle("map-rank-badge--master", rankInfo.current.isMaster);
  }

  const crownNow = isComplete(state.clearedIds, totalSamples);
  if (crownNow !== lastCrownState) {
    lastCrownState = crownNow;
    if (walkerMarker) walkerMarker.setIcon(makeWalkerIcon());
    if (playerMarker) playerMarker.setIcon(makeGpsWalkerIcon());
  }
  syncCompanions();
}

export function focusSlopeOnMap(slopeId) {
  const slope = allSlopes.find((s) => s.id === slopeId);
  if (!slope || !leafletMap) return;
  leafletMap.setView(getSlopeAnchor(slope), 17, { animate: true });
}

export function walkToSlope(slopeId) {
  const slope = allSlopes.find((s) => s.id === slopeId);
  if (!slope || !leafletMap) return;
  const [lat, lng] = getSlopeAnchor(slope);
  startWalkTo(lat, lng);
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
  if (getAppState && getAppState().trialMode) {
    stopWalking();
    walkerPos = [...INITIAL_WALKER_POS];
    walkerTrail = [[...walkerPos]];
    updateWalkerVisual();
    syncCompanions();
    if (leafletMap) {
      leafletMap.setView(walkerPos, 17, { animate: true });
    }
    checkProximity(walkerPos[0], walkerPos[1]);
    onFeedback(null);
    return;
  }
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

function checkProximity(lat, lng) {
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

function handlePosition(lat, lng) {
  if (!leafletMap) return;
  if (lastGpsPos) {
    const dLng = lng - lastGpsPos[1];
    if (dLng < -1e-6) gpsFacingLeft = true;
    else if (dLng > 1e-6) gpsFacingLeft = false;
  }
  lastGpsPos = [lat, lng];
  recordTrailPoint(gpsTrail, lastGpsPos);

  if (!playerMarker) {
    playerMarker = L.marker([lat, lng], {
      icon: makeGpsWalkerIcon(),
      zIndexOffset: 300,
      interactive: false,
    });
  } else {
    playerMarker.setLatLng([lat, lng]);
    const el = playerMarker.getElement();
    const inner = el ? el.querySelector(".walker-icon") : null;
    if (inner) {
      inner.classList.toggle("walker-icon--left", gpsFacingLeft);
    }
  }

  const isTrial = Boolean(getAppState && getAppState().trialMode);
  if (!isTrial) {
    if (!leafletMap.hasLayer(playerMarker)) {
      playerMarker.addTo(leafletMap);
    }
    syncCompanions();
    checkProximity(lat, lng);
  }
}

export function setTrialWalkerActive(isTrial) {
  const dpad = document.getElementById("rpg-dpad");
  if (dpad) {
    dpad.classList.toggle("hidden", !isTrial);
  }
  if (!leafletMap) return;

  const wasTrial = Boolean(walkerMarker);
  if (isTrial) {
    if (playerMarker && leafletMap.hasLayer(playerMarker)) {
      playerMarker.remove();
    }
    if (!walkerMarker) {
      walkerMarker = L.marker(walkerPos, {
        icon: makeWalkerIcon(),
        zIndexOffset: 300,
        interactive: false,
      }).addTo(leafletMap);
    }
    if (!wasTrial || leafletMap.getZoom() < 17) {
      leafletMap.setView(walkerPos, 17, { animate: true });
    }
    syncCompanions();
    checkProximity(walkerPos[0], walkerPos[1]);
  } else {
    stopWalking();
    if (walkerMarker) {
      walkerMarker.remove();
      walkerMarker = null;
    }
    if (targetMarker) {
      targetMarker.remove();
      targetMarker = null;
    }
    if (wasTrial) {
      leafletMap.setZoom(15, { animate: true });
    }
    if (playerMarker) {
      if (!leafletMap.hasLayer(playerMarker)) {
        playerMarker.addTo(leafletMap);
      }
      if (lastGpsPos) {
        checkProximity(lastGpsPos[0], lastGpsPos[1]);
      }
    } else {
      const banner = document.getElementById("gps-banner");
      if (banner) banner.classList.add("hidden");
    }
    syncCompanions();
  }
}

function clearTargetMarker() {
  walkTarget = null;
  if (targetMarker) {
    targetMarker.remove();
    targetMarker = null;
  }
}

function stopWalking() {
  heldDirs.clear();
  clearTargetMarker();
  isMoving = false;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  updateWalkerVisual();
}

function startWalkTo(lat, lng) {
  heldDirs.clear();
  walkTarget = [lat, lng];
  if (targetMarker) targetMarker.remove();
  targetMarker = L.marker([lat, lng], {
    icon: L.divIcon({
      className: "",
      html: '<div class="walk-target"></div>',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    }),
    interactive: false,
    zIndexOffset: 250,
  }).addTo(leafletMap);
  ensureWalkLoop();
}

function ensureWalkLoop() {
  if (rafId !== null) return;
  if (leafletMap && leafletMap.getZoom() < 17) {
    leafletMap.setView(walkerPos, 17, { animate: true });
  }
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(walkStep);
}

function walkStep(now) {
  const dt = Math.min(0.05, Math.max(0.008, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (!getAppState || !getAppState().trialMode || !leafletMap) {
    stopWalking();
    return;
  }

  let moved = false;
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((walkerPos[0] * Math.PI) / 180);

  if (heldDirs.size > 0) {
    clearTargetMarker();
    let dy = 0;
    let dx = 0;
    if (heldDirs.has("up")) dy += 1;
    if (heldDirs.has("down")) dy -= 1;
    if (heldDirs.has("left")) dx -= 1;
    if (heldDirs.has("right")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const norm = Math.hypot(dx, dy);
      const stepM = WALK_SPEED_MPS * dt;
      walkerPos = [
        walkerPos[0] + ((dy / norm) * stepM) / metersPerDegLat,
        walkerPos[1] + ((dx / norm) * stepM) / metersPerDegLng,
      ];
      if (dx < 0) facingLeft = true;
      else if (dx > 0) facingLeft = false;
      moved = true;
    }
  } else if (walkTarget) {
    const dist = haversineMeters(walkerPos[0], walkerPos[1], walkTarget[0], walkTarget[1]);
    const stepM = WALK_SPEED_MPS * dt;
    if (dist <= stepM + 2) {
      walkerPos = [...walkTarget];
      clearTargetMarker();
      moved = true;
    } else {
      const ratio = stepM / dist;
      const dLat = walkTarget[0] - walkerPos[0];
      const dLng = walkTarget[1] - walkerPos[1];
      if (dLng < -1e-7) facingLeft = true;
      else if (dLng > 1e-7) facingLeft = false;
      walkerPos = [walkerPos[0] + dLat * ratio, walkerPos[1] + dLng * ratio];
      moved = true;
    }
  }

  if (moved) {
    recordTrailPoint(walkerTrail, walkerPos);
  }
  isMoving = moved && (heldDirs.size > 0 || walkTarget !== null);
  updateWalkerVisual();

  if (moved) {
    checkProximity(walkerPos[0], walkerPos[1]);
    // 画面端に出そうになったら追従
    const bounds = leafletMap.getBounds().pad(-0.18);
    if (!bounds.contains(walkerPos)) {
      leafletMap.panTo(walkerPos, { animate: false });
    }
  }

  if (heldDirs.size > 0 || walkTarget !== null) {
    rafId = requestAnimationFrame(walkStep);
  } else {
    isMoving = false;
    rafId = null;
    updateWalkerVisual();
  }
}

function bindWalkerControls() {
  if (walkerControlsBound) return;
  walkerControlsBound = true;

  const dpad = document.getElementById("rpg-dpad");
  if (dpad) {
    const releaseAll = () => {
      heldDirs.clear();
      dpad.querySelectorAll(".dpad-btn--pressed").forEach((b) => b.classList.remove("dpad-btn--pressed"));
    };

    dpad.addEventListener("pointerdown", (e) => {
      const btn = e.target.closest("[data-dir]");
      if (!btn) return;
      e.preventDefault();
      const dir = btn.dataset.dir;
      heldDirs.add(dir);
      btn.classList.add("dpad-btn--pressed");
      // 単発タップでも少し歩くように最小ステップを進める
      ensureWalkLoop();
    });

    dpad.addEventListener("pointerup", releaseAll);
    dpad.addEventListener("pointercancel", releaseAll);
    dpad.addEventListener("pointerleave", releaseAll);
  }

  const keyToDir = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    W: "up",
    s: "down",
    S: "down",
    a: "left",
    A: "left",
    d: "right",
    D: "right",
  };

  window.addEventListener("keydown", (e) => {
    const dir = keyToDir[e.key];
    if (!dir) return;
    if (!getAppState || !getAppState().trialMode) return;
    const modal = document.getElementById("modal-overlay");
    const mapScreen = document.getElementById("screen-map");
    if (!mapScreen || !mapScreen.classList.contains("screen--active")) return;
    if (modal && !modal.classList.contains("hidden")) return;
    e.preventDefault();
    heldDirs.add(dir);
    ensureWalkLoop();
  });

  window.addEventListener("keyup", (e) => {
    const dir = keyToDir[e.key];
    if (dir) heldDirs.delete(dir);
  });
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

  const pos = state.trialMode ? walkerPos : lastGpsPos;
  const distM = pos ? minDistanceToSlope(slope, pos[0], pos[1]) : null;
  const isNear = distM !== null && distM <= 50;

  let actionHtml = "";
  if (!slope.is_sample) {
    actionHtml = `
      <div class="speech-box">
        <strong>「さかもん・ゲームは じゅんび<ruby>中<rt>ちゅう</rt></ruby> だよ（これから やってくるよ）」</strong><br>
        <span style="font-size:0.9rem;color:#4b5563;">${slope.story || ""}</span>
      </div>`;
  } else if (cleared) {
    actionHtml = `
      <div class="stack-actions">
        <button type="button" class="btn btn--green btn--xl" data-act="open-card" data-arg="${slope.id}">
          📜 <ruby>坂<rt>さか</rt></ruby>の <ruby>物語<rt>ものがたり</rt></ruby>カードを よむ
        </button>
        <button type="button" class="btn btn--primary btn--lg" data-act="open-rule" data-arg="${slope.id}">
          🎮 もういちど <ruby>遊<rt>あそ</rt></ruby>ぶ
        </button>
      </div>`;
  } else if (isNear) {
    actionHtml = `
      <p class="speech-box">
        ✨ すぐ そばに さかもんが いるよ！（約${Math.round(distM)}m）
      </p>
      <button type="button" class="btn btn--primary btn--xl" data-act="start-encounter" data-arg="${slope.id}">
        さかもんに あう！
      </button>`;
  } else {
    const distNote = distM !== null ? `（いま 約${Math.round(distM)}m）` : "";
    actionHtml = state.trialMode
      ? `<p class="speech-box">
           50m <ruby>以内<rt>いない</rt></ruby>に 近づくと さかもんに 出会えるよ！${distNote}
         </p>
         <button type="button" class="btn btn--trial btn--xl" data-act="walk-to-slope" data-arg="${slope.id}">
           🚶 ここへ <ruby>歩<rt>ある</rt></ruby>く
         </button>`
      : `<p class="speech-box">
           50m <ruby>以内<rt>いない</rt></ruby>に 近づくと さかもんに 出会えるよ！${distNote}<br>
           （おうちで 試したい ときは 右上の「GPS」を OFF に してね）
         </p>`;
  }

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
               ${renderMonsterSvg(monster.id, cleared ? "happy" : "silhouette")}
             </div>
             <div>
               <div style="font-weight:800;font-size:0.95rem;">
                 ${cleared ? "なかまに なった さかもん" : "さかもんの 気配が する！"}
               </div>
               <div style="font-size:0.88rem;color:#374151;">${cleared ? monster.fullNameHtml : "？？？"}</div>
             </div>
           </div>`
        : ""
    }

    ${actionHtml}
  `;
}
