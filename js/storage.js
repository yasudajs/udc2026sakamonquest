const STORAGE_KEY = "sakamon_quest_v2";

const DEFAULT_STATE = {
  clearedIds: [],
  safetySeen: false,
  trialMode: false,
  muted: false,
  mapType: "standard",
  completedAt: null,
  playerName: "",
  customCompanions: null,
  certificateMonsters: null,
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return {
      clearedIds: Array.isArray(parsed.clearedIds) ? parsed.clearedIds : [],
      safetySeen: Boolean(parsed.safetySeen),
      trialMode: Boolean(parsed.trialMode),
      muted: Boolean(parsed.muted),
      mapType: parsed.mapType === "photo" ? "photo" : "standard",
      completedAt: typeof parsed.completedAt === "string" ? parsed.completedAt : null,
      playerName: typeof parsed.playerName === "string" ? parsed.playerName : "",
      customCompanions: Array.isArray(parsed.customCompanions)
        ? parsed.customCompanions.filter((x) => typeof x === "string")
        : null,
      certificateMonsters: Array.isArray(parsed.certificateMonsters)
        ? parsed.certificateMonsters.filter((x) => typeof x === "string")
        : null,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function resetCleared(state) {
  state.clearedIds = [];
  state.completedAt = null;
  state.customCompanions = null;
  state.certificateMonsters = null;
  saveState(state);
  return state;
}
