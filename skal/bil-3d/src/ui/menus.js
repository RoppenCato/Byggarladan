// The menus: the pause menu behind the ☰ button, and the settings. Big buttons, a few things a screen, made for a
// thumb. The words are placeholders.
import { QUALITY } from '../view/quality.js';
import { CARS } from '../data/cars.js';

function sheet(id) {
  const el = document.createElement('div');
  el.id = id;
  el.className = 'sheet';
  el.dataset.ui = '';
  el.hidden = true;
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(el);
  return el;
}

/** The pause menu: back to the road, onto the road when stuck, the map, the settings, the start screen. */
export function createPauseMenu(handlers) {
  const el = sheet('pauseMenu');
  const items = [
    ['resume', '▶️', 'Kör vidare'],
    ['rescue', '🛟', 'Tillbaka till vägen'],
    ['map', '🗺️', 'Karta'],
    ['settings', '⚙️', 'Inställningar'],
    ['start', '🏠', 'Startskärmen'],
  ];
  el.innerHTML = `<div class="sh"><b>Paus</b></div><div class="grid">${items.map(([k, i, n]) => `<button type="button" data-k="${k}"><span>${i}</span>${n}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
    el.hidden = true;
    const fn = handlers[b.dataset.k];
    if (fn) fn();
  }));
  return {
    show() {
      el.hidden = false;
    },
    hide() {
      el.hidden = true;
    },
    get open() {
      return !el.hidden;
    },
  };
}

/**
 * The settings: the car (the stand-ins, all free to try), the sound's volumes, the quality, the controls, the
 * navigation, starting over, the log. `get()` gives the settings, `set(patch)` saves a change; `car()` the car
 * driven and `onCar(id)` another one; `onReset` a new game.
 */
export function createSettings({ get, set, car, onCar, onReset, onLog, onClose, onTilt }) {
  const el = sheet('settings');
  let resetArmed = 0;

  function render() {
    const s = get();
    const seg = (key, options, value) => `<div class="seg">${options.map(([v, n]) => `<button type="button" data-set="${key}" data-v="${v}" class="${String(value) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const slider = (key, label, value, min = 0, max = 1, stepV = 0.05) => `<label class="slider"><span>${label}</span><input type="range" data-slide="${key}" min="${min}" max="${max}" step="${stepV}" value="${value}"></label>`;
    el.innerHTML = `
      <div class="sh"><b>Inställningar</b><button type="button" class="x">Klar</button></div>
      <h4>Bil</h4>
      ${seg('car', CARS.map((c) => [c.id, c.name]), car())}
      <p class="note">Tre provbilar: en liten bil, en sportbil och en pickup som trivs utanför vägen.</p>
      <h4>Ljud</h4>
      ${slider('volume.master', 'Allt', s.volume.master)}
      ${slider('volume.sfx', 'Bilen och staden', s.volume.sfx)}
      <h4>Bild</h4>
      ${seg('quality', [['auto', 'Auto'], ...Object.keys(QUALITY).map((k) => [k, QUALITY[k].name])], s.quality)}
      <h4>Styrning</h4>
      ${seg('controls', [['stick', 'Platta'], ['pedals', 'Pedaler']], s.controls)}
      <p class="note">Platta: en tumme på plattan längst ner. Högre upp går fortare, nedersta raden backar, i sidled svänger du. Pedaler: tryck på GAS och BROMS, sväng med resten av skärmen. På en dator: W A S D, Shift och Q för växlarna, mellanslag för att sladda.</p>
      <p class="note">Var plattan sitter:</p>
      ${seg('stickSide', [['left', 'Vänster'], ['middle', 'Mitten'], ['right', 'Höger']], s.stickSide)}
      <h4>Vägvisning</h4>
      ${seg('navMode', [['full', 'Hel'], ['simple', 'Enkel'], ['off', 'Av']], s.navMode)}
      <p class="note">Hel: en blå linje på vägen och en skylt för svängen. Enkel: bara skylten före en sväng. Av: ingetdera.</p>
      <h4>Svänga</h4>
      ${seg('steering', [['touch', 'Med fingret'], ['tilt', 'Luta mobilen']], s.steering)}
      ${slider('sensitivity', 'Hur snabbt', s.sensitivity, 0.5, 1.5, 0.05)}
      <h4>Övrigt</h4>
      <div class="row2"><button type="button" class="log">Logg och bildrutor</button><button type="button" class="reset">Börja om</button></div>`;
    el.querySelector('.x').addEventListener('click', () => {
      el.hidden = true;
      if (onClose) onClose();
    });
    el.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.set;
      const v = b.dataset.v;
      if (key === 'car') onCar(v);
      else {
        if (key === 'steering' && v === 'tilt' && onTilt) onTilt();
        set({ [key]: v });
      }
      render();
    }));
    el.querySelectorAll('[data-slide]').forEach((inp) => inp.addEventListener('input', () => {
      const key = inp.dataset.slide;
      const v = Number(inp.value);
      if (key.startsWith('volume.')) set({ volume: { ...get().volume, [key.slice(7)]: v } });
      else set({ [key]: v });
    }));
    el.querySelector('.log').addEventListener('click', () => onLog && onLog());
    el.querySelector('.reset').addEventListener('click', (e) => {
      if (Date.now() - resetArmed < 3000) {
        onReset();
        e.target.textContent = 'Ett nytt spel';
        resetArmed = 0;
      } else {
        resetArmed = Date.now();
        e.target.textContent = 'Säker? Tryck igen';
      }
    });
  }

  return {
    show() {
      render();
      el.hidden = false;
    },
    hide() {
      el.hidden = true;
    },
    get open() {
      return !el.hidden;
    },
  };
}
