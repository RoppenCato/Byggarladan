/* TOOL: what the tool keeps, and every word the user reads, as plain data. Changing the tool is changing this file.
   `fields` is what one thing holds. A field: { key, label, type, required, options, hint }.
     type 'text'   one line            type 'area'   many lines         type 'number' a number
     type 'date'   a day               type 'check'  a tick             type 'choice' one of `options`
   The first text field is the thing's heading in the list. A field with `done: true` (a check) puts ticked things last and
   strikes them. `key` is the name the value is saved under: never rename one without a migration (see main.js). */
var TOOL = {
  title: '{{BYGGE}}',
  lead: 'Skriv upp det du vill komma ihåg.',
  save: { key: '{{NYCKEL}}.save', version: 1 },
  fields: [
    { key: 'rubrik', label: 'Rubrik', type: 'text', required: true, hint: 'Vad gäller det?' },
    { key: 'text', label: 'Anteckning', type: 'area', hint: 'Skriv så mycket du vill.' },
    { key: 'klar', label: 'Klar', type: 'check', done: true }
  ],
  words: {
    add: 'Ny', addTitle: 'Ny anteckning', editTitle: 'Ändra', save: 'Spara', cancel: 'Avbryt', remove: 'Ta bort', removed: 'Borttagen.', undo: 'Ångra',
    search: 'Sök', none: 'Här är det tomt. Tryck på Ny för att börja.', noHit: 'Inget hittades.', count: 'st', needed: 'Behöver fyllas i.', notNumber: 'Skriv en siffra.',
    onlyHere: 'Det du skriver sparas bara på den här mobilen eller datorn.',
    notKept: 'Här går det inte att spara. Det du skriver finns kvar tills sidan stängs.',
    trial: 'Provläge: det här är inte din riktiga lista.',
    more: 'Kopia', toFile: 'Spara en kopia till fil', fromFile: 'Läs in en kopia', copy: 'Kopiera allt som text', copied: 'Kopierat.', readIn: 'Inläst.', badFile: 'Den filen gick inte att läsa.', yes: 'Ja', no: 'Nej'
  }
};
if (typeof module !== 'undefined') module.exports = TOOL;
