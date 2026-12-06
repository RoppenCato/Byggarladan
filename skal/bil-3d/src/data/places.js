// The kinds of places as the screen shows them: the word, the chip's words on the map, the colour of the icon and
// the ring, the icon, and `what`: a line shown on the map when the place is tapped. A kind of the map that is not
// here is not a place of the game. Pure data. Placeholders, in Swedish: the game's own words replace them.
export const PLACE_KINDS = {
  station: { name: 'Station', near: 'Stationen', color: '#3b82f6', icon: '🚆', what: 'Järnvägsstationen.' },
  supermarket: { name: 'Affär', near: 'Affärer', color: '#ef4444', icon: '🛒', what: 'En affär.' },
  food: { name: 'Restaurang', near: 'Mat', color: '#f2a007', icon: '🍔', what: 'Något att äta.' },
  pharmacy: { name: 'Apotek', near: 'Apotek', color: '#22c55e', icon: '💊', what: 'Ett apotek.' },
  hotel: { name: 'Hotell', near: 'Hotell', color: '#14b8a6', icon: '🛏️', what: 'Ett hotell.' },
  fuel: { name: 'Bensinstation', near: 'Bensin', color: '#ff8a1f', icon: '⛽', what: 'En bensinstation.' },
  garage: { name: 'Verkstad', near: 'Verkstad', color: '#94a3b8', icon: '🔧', what: 'En bilverkstad.' },
  dealer: { name: 'Bilhandlare', near: 'Bilhandlare', color: '#ffd400', icon: '🚗', what: 'En bilhandlare.' },
  carwash: { name: 'Biltvätt', near: 'Biltvätt', color: '#38bdf8', icon: '🫧', what: 'En biltvätt.' },
  school: { name: 'Skola', near: 'Skolor', color: '#a855f7', icon: '🏫', what: 'En skola.' },
  civic: { name: 'Stadshus', near: 'Stadshus', color: '#64748b', icon: '🏛️', what: 'Ett kontor som staden har.' },
  culture: { name: 'Kultur', near: 'Kultur', color: '#d946ef', icon: '🎭', what: 'Ett museum, en teater eller ett bibliotek.' },
  hospital: { name: 'Sjukhus', near: 'Sjukhus', color: '#f43f5e', icon: '🏥', what: 'Ett sjukhus.' },
  // Where the delivery goes (its ring only).
  drop: { name: 'Leverans', near: 'Leverans', color: '#a78bfa', icon: '📦' },
};
