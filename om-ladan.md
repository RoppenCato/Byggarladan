# Om lådan

Varför Byggarlådan ser ut som den gör. Robins beslut står med hans namn, datum och egna ord. Det Claude har valt är
märkt "mitt val", så att Robin kan döma det. Det som är öppet står sist. När något ändras, ändra det här; ingen
daterad rad under en gammal.

## Vad den är

Pontus är Robins lillebror. Han är 29, kan inte programmera och är inte van vid datorer. Han pratar svenska. Han är
bilplåtslagare och mekaniker, utbildad på Tesla, och gör musik med Suno. Han har både dator och mobil.

Lådan är Robins spelguide (`2D_Game_Template`) omskriven så att Pontus kan använda Claude och Claude Code som Robin gör:
säga vad han vill ha, och få det byggt och visat.

## Robins beslut

- **Pontus ska bygga spel till dator och mobil, och egna hemsidor och appar.** (Robin, 2026-12-06: "Det vore nice om han
  kunde göra olika typer av spel till dator/telefon men också egna hemsidor och appar (lite så som vi har gjort)")
- **Han skriver vanlig text, och Claude pratar inte tekniskt.** (Robin, 2026-12-06: "Min tanke är att han helt skriver som
  vanlig text med claude och så hjälper claude honom genom att inte prata så tekniskt.")
- **Det är ingen kurs.** (Robin, 2026-12-06: "Tanken är att han ska används Claude och claude code. Inte att du ska
  ”lära honom”" och "Jag menade att han ska chatta med claude liknande jag gör. Inte att det ska vara en kurs osv. Jag kommer
  själv visa hur han gör. Men hans claude instruktioner måste vara anpassade efter hans nivå.")
- **En Claude, inte tre ateljéer.** (Robin, 2026-12-06: "En claude som gör allt för honom")
- **Förberedda skal som snabbt blir utkast att prova.** (Robin, 2026-12-06: "Jag tror det är bra om han har några utkast
  på spel (alltså förberedda skal) som kan slänga upp enkla utkast att testa.")
- **Inte Blender, inte Sonic Pi. Claude skapar i kod.** (Robin, 2026-12-06: "hans version nog inte ska använda blender
  eller sonicpi. Utan låta claude skapa med python eller så.")
- **Spelen är webbläsarspel.** (Robin, 2026-12-06: "Och att spelen blir webläsarspel.")
- **Enkelt.** (Robin, 2026-12-06: "Vi vill göra det enkelt.")
- **Ett eget repo som Robin klonar till Pontus dator.** (Robin, 2026-12-06: "Ja det bästa är väl att skapa ett repo som
  jag kan clona till hans dator sen?")
- **Robins körspelsmall ska följa med.** (Robin, 2026-12-06: "Theres a new game template added for a driving game. Make
  sure that will be part of his package") Mallen är `starters\driving-3d` i Robins spelguide, gjord samma dag ur MrDriver.
  Den blir skalet `bil-3d`.
- **Suno och hans jobb är saker att bygga kring.** (Robin, 2026-12-06: "Han tycker om att göra AI musik också med Suno
  (men jag vet inte hur han brukar jobba där)" och "Han jobbar med bilar (bilplåtslagare/mekaniker, utbildad på tesla bilar). Du kanske
  kan göra något med det han kan ha användning för.")

## Claudes val ("mitt val")

- **Namnet Byggarlådan** och repot `RoppenCato/Byggarladan`, privat.
- **JavaScript i webbläsaren, inte Python.** Robin skrev "python eller så". Ett spel i webbläsaren körs ändå i
  JavaScript, så med det behövs bara ett hjälpprogram på datorn (Node) och inget byggsteg. Python tas in först om ett
  bygge behöver det.
- **Regeln "utkast först, frågor sen".** Pontus får något att prova innan han får frågor. Robins 25 startfrågor blev åtta,
  i `docs\fragor.md`.
- **Vilka skal:** tryck och fånga, gå runt uppifrån, hoppa från sidan, köra bil uppifrån, rutnät, hemsida, verktyg.
  Vilka som är byggda står i `docs\skalen.md`.
- **Två körskal.** `bil` är det lilla (uppifrån, en bana, går direkt som de andra). `bil-3d` är Robins mall, det stora.
  Pontus Claude tar det lilla för ett snabbt utkast och det stora när han vill köra i en stad.
- **`bil-3d` är undantaget från "inget byggsteg".** Det är skrivet med Vite och Three.js och har egna hjälpprogram, så
  verktygen kopierar det som det är och kontrollerar det med dess egna tester. Hur står i `docs\plattform.md`.
- **Varje bygge är en egen mapp med allt det behöver** (`byggen\<namn>\`), gjord av ett verktyg ur `grund\` och ett skal.
  Då går ett bygge att lägga ut som det är, och ett trasigt bygge förstör inget annat.
- **En sida för dator och mobil.** Skärmen mäts i enheter där den korta sidan alltid är 360, så samma spel går upprätt på
  mobilen och i ett brett fönster. Allt går med finger och med tangenter.
- **Bilder ritade i kod, ljud gjorda i kod, Suno-låtar spelade som de är.** Ingen klippning av låtar: det kräver ett
  program till.
- **Robins papper följer med, förenklade:** beslut med namn och datum (`beslut.md`), idébank (`docs\ideer.md`), en del i
  taget (`docs\delar.md`, en fil i stället för en per kapitel), tre förslag vid stora val, "klart betyder provat", och de
  82 misstagen (`docs\common-mistakes.md`, oförändrad).
- **Tre regler för hans jobb:** aldrig påhittade siffror om bilar, aldrig kunders uppgifter på en öppen sida, inget som
  kopplas till arbetsgivarens system.
- **Det som är för Claude är på engelska** (`docs\plattform.md`, `docs\laget.md`, `docs\skal.md`, koden). Allt Pontus ser
  är på svenska.

## Vad som kommer från Robins mall

Från `starters\browser-2.5d`: felloggen och bildruteloggen (`grund\src\log.js`), sparandet med version och flytt
(`save.js`), de två kontrollerna (`grund\tools\`), testkörningen (`grund\tests\run.js`), och sättet att skriva varje fil
så att den går i Node. `docs\common-mistakes.md` är mallens `lessons\common-mistakes.md`. Utelämnat: Blender-kedjan,
Sonic Pi, Mixamo, de tre chattarna, Phaser och Vite, Cloudflare, servern för flera spelare.

## Provat och inte provat

- **Provat i molnet, 2026-12-06:** kontrollerna går igenom för varje skal som står under "Finns" i `docs\skalen.md`; vart
  och ett är använt i en riktig webbläsare i mobilstorlek och datorstorlek, med finger och med mus eller tangenter, utan
  fel i loggen; ljudet startar vid första trycket; ett bygge öppnas direkt från filen; sidan med alla skalen
  (`verktyg\visa-skalen.mjs`) fungerar som en privat sida i Claude-appens visare.
- **Inte här än, 2026-12-06:** skalet `bil-3d`. Mallen låg bara på Robins dator när lådans verktyg gjordes redo för den.
  Verktygen är provade med ett låtsasskal, inte med mallen själv.
- **Inte provat:** något på Pontus dator. Hur Claude-appens frågor om lov ser ut för en nybörjare. Om Claude på hans dator
  har verktyget som lägger ut en privat sida till mobilen. Hur något låter (det hör bara Pontus och Robin). I appens
  visare går det inte att spara en fil, så verktygets "Spara en kopia till fil" fungerar bara i en vanlig webbläsare.

## Öppet, för Robin

- Texten i `CLAUDE.md`: Robin har sett ett första utkast som bild men inte sagt något om orden.
- Listan över skal: stryk och lägg till.
- Namnet Byggarlådan.
- Vems GitHub repot ska ligga på när Pontus bygger, och om hans sparade ändringar ska skickas dit. Se `README.md`.
