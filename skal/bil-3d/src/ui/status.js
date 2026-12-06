// What the player has, on screen while driving: the money (top right, with "+570" rising from it when paid), and
// toasts for news in the stack at the top. The words and the money's sign are placeholders.

/** A sum as the screen shows it: Swedish kronor ("1 250 kr"). A game with its own money changes this one line. */
export const money = (n) => `${Math.round(n).toLocaleString('sv-SE')} kr`;

export function createStatus(root) {
  const el = document.createElement('div');
  el.id = 'wallet';
  el.innerHTML = `<div class="wallet"><b class="money">${money(0)}</b></div><div class="toasts"></div>`;
  root.appendChild(el);
  const moneyEl = el.querySelector('.money');
  const toasts = el.querySelector('.toasts');
  let shown = null;

  function pop(text, kind = 'plus') {
    const p = document.createElement('div');
    p.className = `pop ${kind}`;
    p.textContent = text;
    el.querySelector('.wallet').appendChild(p);
    setTimeout(() => p.remove(), 1600);
  }

  return {
    /** Shows the state: the money. */
    show(state) {
      if (shown !== state.money) {
        moneyEl.textContent = money(state.money);
        shown = state.money;
      }
    },
    /** A short message at the top, gone after a few seconds. `kind`: info | level (good news) | warn. */
    toast(text, kind = 'info', ms = 3200) {
      // Two at most: an older one makes room. A tap puts one away at once (main.js, the top stack).
      while (toasts.children.length >= 2) toasts.firstChild.remove();
      const t = document.createElement('div');
      t.className = `toast ${kind}`;
      t.textContent = text;
      toasts.appendChild(t);
      setTimeout(() => t.classList.add('out'), ms - 400);
      setTimeout(() => t.remove(), ms);
    },
    /** The rules' events as pops and toasts. */
    events(events) {
      for (const e of events) {
        if (e.t === 'paid') pop(`${e.amount > 0 ? '+' : '−'}${money(Math.abs(e.amount))}`, e.amount > 0 ? 'plus' : 'minus');
        if (e.t === 'refused') this.toast(e.reason, 'warn');
      }
    },
  };
}
