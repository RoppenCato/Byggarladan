# Skalen

Ett skal är ett litet färdigt bygge som går att prova direkt. När Pontus kommer med en idé tar du det skal som ligger
närmast, klär om det till hans idé och visar honom (se "Utkast först, frågor sen" i `CLAUDE.md`).

Alla skal delar samma grund (`grund\`), går med finger och med tangenter, och ser rätt ut både på en mobil som hålls
upprätt och i ett brett fönster. Bilderna ritas i kod, ljuden görs i kod.

Vilka skal som ska finnas är Claudes förslag ("mitt val", 2026-12-06). Robin kan stryka och lägga till.

## Finns

| Skal | Vad det är | Idéer det passar |
| --- | --- | --- |
| `tryck` | **Tryck och fånga.** Saker faller. Tryck på de rätta i tid, låt de fel vara. Tre liv, det går fortare och fortare. | Fånga muttrar, spräck ballonger, smäll flugor, sortera bra delar från dåliga. Allt som är "tryck på rätt sak i tid". |
| `rutnat` | **Hitta paren.** Ett bräde med kort som vänds två i taget. Fyra brädor, från 12 till 24 kort. Minst antal drag sparas. | Memory, pussel, brädspel, kortspel. Allt som är "ett bräde, ett drag i taget". |
| `hemsida` | **En hemsida.** En sida med rubrik, text, länkar och en spelare för hans låtar. Ingen spelyta: en vanlig sida som rullar. | Hans musik, en sida om ett bygge, en inbjudan. |
| `verktyg` | **Ett verktyg.** En lista, ett formulär och det som skrivits in sparat på mobilen eller datorn. Sök, bocka av, ångra, kopia till fil. | Anteckningar bil för bil, checklistor, räkna tid och delar. |

## Kommer

| Skal | Vad det är | Idéer det passar |
| --- | --- | --- |
| `uppifran` | **Gå runt, sett uppifrån.** En figur som går åt alla håll, saker att plocka, sådant att akta sig för. | Äventyr, labyrint, samla saker, jaga och bli jagad. |
| `sidan` | **Hoppa, sett från sidan.** En figur som springer och hoppar mellan plattor. | Hoppspel, springa i mål, samla mynt. |
| `bil` | **Köra bil, sett uppifrån.** En bil som gasar, bromsar och svänger på en bana. | Racing på tid, parkera, köra bud. |
| `bil-3d` | **Köra bil i en stad, i 3D.** Robins körspelsmall ur MrDriver: en bil, en stad byggd från en karta, kamera, en linje som visar vägen, och ett jobb (köra ut en leverans). Går att köra i en riktig stad från kartan. Det stora skalet: har egna hjälpprogram och hämtas första gången från nätet. | Köra i sin egen stad, köra bud, taxi, bärgning, en verkstad att köra till. |

## Prova alla på en gång

`node verktyg/visa-skalen.mjs` gör en sida med en knapp för varje skal (`_prov\skalen\`, öppnas på provsidan). Bra när
Pontus inte vet vad han vill bygga: visa sidan och låt honom trycka runt.

## När inget skal passar

Säg det rakt. Ta det närmaste och säg vad som skiljer, eller bygg på `grund\` utan skal: en tom sida med
`grund\` kopplad är också en början. Ett bygge får blanda: ett spel kan ha en lista, ett verktyg kan ha ett litet spel.

## Ett nytt skal

Ett skal är en mapp under `skal\` med `index.html`, `src\`, `tests\` och `SKAL.md`. `{{BYGGE}}` (namnet), `{{NYCKEL}}`
(mappnamnet) och `{{DATUM}}` fylls i när ett bygge görs. Kontrollera alla skal med `node verktyg/kontroll.mjs --skal`.
Blir ett av Pontus byggen något han vill utgå från igen, gör ett skal av det och skriv upp det här.
