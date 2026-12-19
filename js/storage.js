const STORAGE_KEY = "sakamon_quest_v2";

const DEFAULT_STATE = {
  clearedIds: [],
  safetySeen: false,
  trialMode: false,
  muted: false,
  mapType: "standard",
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
  saveState(state);
  return state;
}
