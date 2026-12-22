# Skalen

Ett skal är ett litet färdigt bygge som går att prova direkt. När Pontus kommer med en idé tar du det skal som ligger
närmast, klär om det till hans idé och visar honom (se "Utkast först, frågor sen" i `CLAUDE.md`). Passar idén flera
skal får han två eller tre utkast att välja bland (se "När idén passar flera skal" här nedanför).

Skalen är dina, inte hans. Pontus ser aldrig den här listan och hör aldrig vad skalen heter: han ser utkast av sin
egen idé (Robin, 2026-12-13: "Jag vill generellt inte att Pontus ska titta på en sån "skalen" grej").

Alla skal går med finger och med tangenter, och ser rätt ut både på en mobil som hålls upprätt och i ett brett
fönster. Bilderna ritas i kod, ljuden görs i kod (färdiga ljud att byta till finns i `ljudlada\`). Alla utom ett delar samma grund (`grund\`) och går direkt.
Undantaget är `bil-3d`, det stora skalet, som har egna hjälpprogram (se under tabellen).

Vilka skal som ska finnas är Claudes förslag ("mitt val", 2026-12-06). Robin kan stryka och lägga till.

## Finns

| Skal | Vad det är | Idéer det passar |
| --- | --- | --- |
| `tryck` | **Tryck och fånga.** Saker faller. Tryck på de rätta i tid, låt de fel vara. Tre liv, det går fortare och fortare. | Fånga muttrar, spräck ballonger, smäll flugor, sortera bra delar från dåliga. Allt som är "tryck på rätt sak i tid". |
| `rutnat` | **Hitta paren.** Ett bräde med kort som vänds två i taget. Fyra brädor, från 12 till 24 kort. Minst antal drag sparas. | Memory, pussel, brädspel, kortspel. Allt som är "ett bräde, ett drag i taget". |
| `hemsida` | **En hemsida.** En sida med rubrik, text, länkar och en spelare för hans låtar. Ingen spelyta: en vanlig sida som rullar. | Hans musik, en sida om ett bygge, en inbjudan. |
| `verktyg` | **Ett verktyg.** En lista, ett formulär och det som skrivits in sparat på mobilen eller datorn. Sök, bocka av, ångra, kopia till fil. | Anteckningar bil för bil, checklistor, räkna tid och delar. |
| `uppifran` | **Gå runt, sett uppifrån.** En figur i ett rum med väggar. Plocka alla saker så öppnas dörren till nästa nivå. Röda som går fram och tillbaka, och röda som vaknar och jagar. Tre liv. | Äventyr, labyrint, samla saker, jaga och bli jagad. |
| `sidan` | **Hoppa, sett från sidan.** En figur som springer och hoppar mellan plattor, över hål och taggar, till en flagga. Kort tryck ger lågt hopp, hållet tryck högt. Banorna görs av sig själva eller ritas för hand. Tre liv. | Hoppspel, springa i mål, samla mynt. |
| `bil` | **Köra bil, sett uppifrån.** En bil som gasar, bromsar och svänger på en bana med gräs utanför. Tre varv på tid, bästa tiden sparas för varje bana. Motorn hörs och växlar. Det lilla körskalet: går direkt som de andra. | Racing på tid, parkera, köra bud. |
| `bil-3d` | **Köra bil i en stad, i 3D.** Robins körspelsmall ur MrDriver: en bil sedd bakifrån, en stad byggd från en karta, en blå linje som visar vägen, en rund karta, dag och natt, och ett jobb (köra ut en leverans som ger pengar). En påhittad stad följer med. Går att köra i en riktig stad från kartan. | Köra i sin egen stad, köra bud, taxi, bärgning, en verkstad att köra bilar till. |

**`bil-3d` är det stora skalet.** Det har egna hjälpprogram som hämtas från nätet första gången för varje bygge (ungefär en
minut; säg det till Pontus innan), en egen provsida och en byggd kopia som är den som visas under "Mina byggen" och går till
mobilen. Verktygen sköter det mesta: `nytt-bygge.mjs` ger bygget ett eget namn och en egen rad i `.claude\launch.json`.
Resten står i byggets `docs\skal.md` och i `docs\plattform.md`. Vill Pontus bara ha ett snabbt bilspel sett uppifrån är
det lilla skalet `bil` rätt.

## Med hans musik

Pontus gör musik i Suno, och den går att bygga in i nästan allt här: en låt i ett spel, en egen sida med hans låtar,
en låtbok, och hjälp med text och stil till nya låtar. Hela listan, och vad som gäller hos Suno, står i `docs\suno.md`.
Nämn en idé därifrån när den passar det han håller på med. Musiken är hans: föreslå, tvinga inte.

## Med hans jobb

Pontus är bilplåtslagare och mekaniker. Mycket här går att klä om till det: anteckningar jobb för jobb, en egen
momentbok, delar som väntar, och spel med bucklor, bärgare och elbilar. Hela listan, färdiga fält till skalet
`verktyg`, och vad som gäller om siffror, kunder och högvolt står i `docs\bilar.md`. Nämn en idé därifrån när den
passar. Bilar kan han mer om än du.

## När idén passar flera skal

Säger han något brett ("jag vill göra ett bilspel") vet ingen än vilket spel han ser framför sig. Då gör du ett utkast
ur varje skal som passar på riktigt, två eller tre, alla klädda till hans idé, och låter honom prova och välja (Robin,
2026-12-13: "visa honom några olika varianter hur spelet kan se ut och köras, så att han lättare kan välja en bas").
Stegen står i `CLAUDE.md`, under "En bred idé får några varianter".

- **Varianterna ska spelas olika.** Sett uppifrån eller i 3D, köra eller trycka, på tid eller på poäng. Samma skal
  i två färger är inte två varianter.
- **Alla ska vara hans idé.** Sa han bilspel ska det vara bilar i alla, och namnet ska komma ur hans ord. Ett skal
  som redan är hans idé (`bil` och `bil-3d` för ett bilspel) får bara namnet och raden om hur man spelar.
- **Ta inte med ett skal som inte passar** för att få ihop tre. Läs skalets `SKAL.md`, under "Ideas it does not
  fit", innan du klär om det.
- **Det stora skalet hämtar hjälpprogram.** Är `bil-3d` en av varianterna: säg det först ("ett av dem tar ungefär
  en minut den första gången"), och sätt igång hämtningen innan du gör de små.
- **Det som måste ritas om tar längst tid.** Gör det sist, och visa de andra under tiden. En bil, en gubbe och ett djur
  finns färdiga i grunden (`grund\figure.js`): börja där, så blir det mindre att rita.

| Han säger | Varianter som spelas olika |
| --- | --- |
| "ett bilspel" | `bil`: en bana sedd uppifrån, tre varv på tid. `bil-3d`: en stad i 3D, kör ut en leverans. Som trea, om han inte har sagt att han vill köra: `tryck`, bilar som rullar genom verkstan, där han trycker på dem med bucklor och låter de nylackade vara. Bilarna finns färdiga i grunden (`Figure.car` uppifrån, `Figure.carSide` från sidan), så ingen bil ritas från början. `uppifran` och `sidan` passar inte: där går en figur, den kör inte. |
| "ett spel med en figur" (en hund, en robot, han själv) | `uppifran`: gå runt och samla, akta sig för de röda. `sidan`: springa och hoppa till en flagga. `tryck`: fånga det som faller. |
| "ett spel om verkstaden" | `tryck`: fånga rätt delar. `uppifran`: samla delarna och akta sig för truckarna. `rutnat`: hitta paren bland delar och verktyg. |
| "ett tänkarspel" | `rutnat` är det enda som är ett drag i taget. Ett utkast. |

Tabellen är exempel, inte en lista att följa: läs idén och skalen. Ett verktyg eller en hemsida får ett utkast: där
är det innehållet som skiljer, inte hur det spelas, och det frågar du om efteråt.

**Vet han inte vad han vill bygga:** visa inte skalen. Ge tre idéer i vanliga ord, tagna ur det han tycker om (bilar,
musik, jobbet: se `docs\bilar.md` och `docs\suno.md`), en rad för varje. När han har valt en får han utkast.

## Sidan med alla skalen är för dig och Robin

`node verktyg/visa-skalen.mjs` gör en sida med en knapp för varje skal (`_prov\skalen\`, öppnas på provsidan). Den är
till för att se över skalen efter en ändring i grunden. Visa den inte för Pontus. `bil-3d` är inte med på den sidan:
det visas genom att göra ett bygge av det.

## När inget skal passar

Säg det rakt. Ta det närmaste och säg vad som skiljer, eller bygg på `grund\` utan skal: en tom sida med
`grund\` kopplad är också en början. Ett bygge får blanda: ett spel kan ha en lista, ett verktyg kan ha ett litet spel.

## Ett nytt skal

Ett skal är en mapp under `skal\` med `index.html`, `src\`, `tests\` och `SKAL.md`. `{{BYGGE}}` (namnet), `{{NYCKEL}}`
(mappnamnet) och `{{DATUM}}` fylls i när ett bygge görs. Kontrollera alla skal med `node verktyg/kontroll.mjs --skal`.
Ett skal med en egen `package.json` räknas som ett skal med egna hjälpprogram och kopieras som det är (`docs\plattform.md`).
Blir ett av Pontus byggen något han vill utgå från igen, gör ett skal av det och skriv upp det här.
