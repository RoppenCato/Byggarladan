// The player's settings on the device, apart from the game's save: under one key with a version and a migration a
// step; a broken or missing one gives the defaults, never a crash.

// The settings' key on the device. The box fills in the build's own key when it makes a build from the shell.
const KEY = '{{NYCKEL}}.settings';
export const SETTINGS_VERSION = 1;

export function defaultSettings() {
  return {
    v: SETTINGS_VERSION,
    quality: 'auto', // 'auto' | 'high' | 'medium' | 'low'
    detected: null, // the level auto mode settled on last time
    volume: { master: 0.8, music: 0.6, sfx: 0.9 },
    controls: 'stick', // 'stick' (one thumb on a pad: its height the speed, sideways the steering) | 'pedals'
    stickSide: 'right', // where the stick's pad sits: 'left' | 'middle' | 'right'
    navMode: 'full', // the navigation: 'full' (the line on the road and the turn sign) | 'simple' (the sign near a turn) | 'off'
    startHints: 0, // how many times the driving hint was shown at a start (three, then no more)
    steering: 'touch', // 'touch' | 'tilt'
    sensitivity: 1,
    howtoSeen: false, // "How to play" shown once at the first start
  };
}

const MIGRATIONS = {
  // 0 → 1: the first version; nothing to move.
};

/** Reads the settings from a storage (localStorage by default); defaults when missing or unreadable. */
export function loadSettings(storage = safeStorage()) {
  try {
    const raw = storage && storage.getItem(KEY);
    if (!raw) return defaultSettings();
    let s = JSON.parse(raw);
    if (!s || typeof s !== 'object') return defaultSettings();
    let v = s.v || 0;
    while (v < SETTINGS_VERSION) {
      const m = MIGRATIONS[v];
      if (m) s = m(s);
      v++;
      s.v = v;
    }
    const d = defaultSettings();
    return { ...d, ...s, volume: { ...d.volume, ...(s.volume || {}) } };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings, storage = safeStorage()) {
  try {
    if (storage) storage.setItem(KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

function safeStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
