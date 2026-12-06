// "How to play": the game on one screen, for a new player. Shown once at the first start and from the start
// screen's button. Short, an icon a point. Driving is told for the controls chosen. The words are placeholders.

const STICK = [
  ['🕹️', 'Köra', 'Håll tummen på plattan längst ner. Högre upp går fortare: 15, 30, 50, 70, 90. STOPP står still, BACKA backar. Släpp så stannar bilen.'],
  ['👆', 'Svänga', 'Dra tummen åt vänster eller höger på plattan. Mitten är rakt fram, längre ut svänger mer. Plattan kan sitta till vänster, i mitten eller till höger (Inställningar).'],
  ['💨', 'Sladda', 'Tryck två gånger snabbt med tummen: handbromsen! Baken glider ut i kurvan.'],
];
const PEDALS = [
  ['🚗', 'Köra', 'Tryck på GAS för att köra ett steg fortare och på BROMS för ett steg saktare. Håll BROMS för att stanna. Bilen håller farten själv.'],
  ['👆', 'Svänga', 'Håll ett finger på vänster eller höger sida av skärmen. Längre från mitten svänger mer. Du kan också luta mobilen (Inställningar).'],
  ['💨', 'Sladda', 'Tryck på BROMS två gånger snabbt: handbromsen! Baken glider ut i kurvan.'],
];
const KEYS = ['⌨️', 'På en dator', 'W är gasen, S bromsen (och backen), A och D svänger. Shift växlar upp: varje växel går fortare. Q växlar ner. Håll mellanslag för att sladda.'];

const POINTS = [
  ['📦', 'Leveranser', 'Följ den blå linjen och stanna i ringen. Du får betalt efter sträckan, och nästa leverans är klar direkt.'],
  ['🗺️', 'Karta', 'Tryck på den runda kartan för att se hela staden. Tryck på en plats och sedan "Kör dit".'],
  ['🛟', 'Fastnat?', 'Tryck på "Tillbaka till vägen" (den kommer efter en krock, och finns alltid under ☰): bilen ställs på gatan.'],
];

/** `controls()` gives the controls chosen ('stick' or 'pedals'), read each time the screen opens. */
export function createHowTo({ onClose, controls = () => 'stick' } = {}) {
  const el = document.createElement('div');
  el.id = 'howto';
  el.className = 'sheet';
  el.dataset.ui = '';
  el.hidden = true;
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(el);
  const close = () => {
    el.hidden = true;
    if (onClose) onClose();
  };
  function render() {
    const points = [...(controls() === 'pedals' ? PEDALS : STICK), KEYS, ...POINTS];
    el.innerHTML = `
    <div class="sh"><b>Så kör du</b><button type="button" class="x">Kör!</button></div>
    ${points.map(([icon, title, text]) => `<div class="hp"><span>${icon}</span><div><b>${title}</b><p>${text}</p></div></div>`).join('')}
    <button type="button" class="go">Nu kör vi!</button>`;
    el.querySelector('.x').addEventListener('click', close);
    el.querySelector('.go').addEventListener('click', close);
  }
  render();
  return {
    show() {
      render();
      el.hidden = false;
      el.scrollTop = 0;
    },
    get open() {
      return !el.hidden;
    },
  };
}
