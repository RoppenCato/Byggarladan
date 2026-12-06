// The game being played: the rules' state, kept on the device and changed only through the rules
// (`src/rules/game.js`). Every action goes through `act`; the events go to whoever listens (the money on screen, the
// sound). The save is written after anything that pays, and at most every few seconds for the rest.

import { newGame, apply, readSave } from '../rules/game.js';

// The save's key on the device. The box fills in the build's own key when it makes a build from the shell, so two
// builds on the same test page never read each other's save.
const KEY = '{{NYCKEL}}.save';

function storage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function createSession({ store = storage(), fresh = false } = {}) {
  let state = (!fresh && store && readSave(store.getItem(KEY))) || newGame();
  const listeners = new Set();
  let dirty = false;
  let lastWrite = 0;

  function write() {
    dirty = false;
    lastWrite = Date.now();
    try {
      if (store) store.setItem(KEY, JSON.stringify(state));
    } catch {
      // A full or blocked storage: the game goes on; the next write tries again.
      dirty = true;
    }
  }

  const api = {
    get state() {
      return state;
    },
    /** One action through the rules; the events to every listener; the save soon after. */
    act(action) {
      const r = apply(state, action);
      if (r.state !== state) {
        state = r.state;
        dirty = true;
        if (r.events.some((e) => e.t === 'paid') || Date.now() - lastWrite > 4000) write();
      }
      for (const fn of listeners) fn(r.events, state);
      return r;
    },
    /** Saves now if anything changed (on leaving the page). */
    flush() {
      if (dirty) write();
    },
    /** `fn(events, state)` after every action. */
    onEvents(fn) {
      listeners.add(fn);
    },
    /** A new game: the old save is gone. */
    reset() {
      state = newGame({ town: state.town });
      write();
      for (const fn of listeners) fn([{ t: 'loaded' }], state);
    },
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => api.flush());
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && api.flush());
  }
  return api;
}
