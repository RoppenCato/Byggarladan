# Byggarlådan

Pontus låda för att bygga spel, hemsidor och små verktyg genom att chatta med Claude. Den här sidan är till dig, Robin:
så sätter du upp den på hans dator. Pontus behöver aldrig läsa den.

Vad lådan är och varför den ser ut som den gör: `om-ladan.md`. Vad Claude får veta om Pontus: `CLAUDE.md`.

## Sätt upp på Pontus dator

1. **Claude.** Installera Claudes skrivbordsapp och logga in med Pontus eget konto. Claude Code finns i appen, så han
   behöver ingen terminal. Han behöver ett abonnemang där Claude Code ingår (Pro eller högre när jag kollade 2026-12-06).
2. **Git.** Installera Git för Windows. Claude sparar varje ändring med det, och "ångra det senaste" bygger på det.
3. **Node.** Installera Node (LTS-versionen). Det är det enda hjälpprogrammet lådan behöver: provsidan, kontrollerna och
   verktyget som gör ett nytt bygge.
4. **Klona.** Lägg lådan i en mapp utan mellanslag, till exempel `C:\dev\Byggarladan`:
   `git clone https://github.com/RoppenCato/Byggarladan.git C:\dev\Byggarladan`
   Repot är privat, så du loggar in med ditt GitHub-konto när Git frågar.
5. **Öppna mappen i Claude-appen**, under Code, och välj mappen.
6. **Prova att det går.** Skriv till exempel: "Jag vill göra ett spel där man fångar muttrar som faller." Claude ska göra
   ett bygge ur skalet `tryck`, visa det bredvid chatten och säga hur man provar. Det är provet på att allt sitter.
7. **Prova körspelet.** Skriv till exempel: "Jag vill köra bil i en stad." Claude ska göra ett bygge ur skalet `bil-3d`.
   Det är din körspelsmall, och det enda skalet som hämtar egna hjälpprogram från nätet: första gången för varje bygge,
   ungefär en minut, och datorn måste vara uppkopplad då. Sedan går det utan nät.

## Saker du bestämmer vid uppsättningen

- **Vart sparas hans ändringar?** Som det är nu sparar Claude i mappen på hans dator (git). Ska de också skickas till
  GitHub finns två vägar: du bjuder in hans GitHub-konto till det här repot, eller han får en egen kopia av repot på sitt
  eget konto. Utan GitHub fungerar allt på datorn, men det finns ingen kopia någon annanstans.
- **Språk.** Claude svarar på svenska eftersom `CLAUDE.md` säger det. Appens egna knappar och rutor är en inställning i
  appen; den har jag inte provat.
- **Frågor om lov.** Appen frågar innan Claude kör saker. Visa honom en gång vad rutan betyder. Vill du att han slipper
  de vanligaste frågorna kan du säga till Claude: "lägg till tillstånd för node och git i den här mappen".

## Så provar du själv, utan Pontus

```
node verktyg/kontroll.mjs --skal                        kontrollerar alla skal
node verktyg/nytt-bygge.mjs tryck "Fånga muttrarna"     gör ett bygge i byggen\fanga-muttrarna
node verktyg/nytt-bygge.mjs bil-3d "Min stad"           körspelet: sedan npm install i byggen\min-stad, en gång
node verktyg/server.js                                  provsidan: http://localhost:8791
node verktyg/visa-skalen.mjs                            en sida med alla skalen: http://localhost:8791/_prov/skalen/
node verktyg/server.js 8791 --lan                       samma, och mobilen på samma wifi kan öppna den
```

Ett bygge går också att öppna direkt: dubbelklicka på `index.html` i byggets mapp. Det gäller inte körspelet (`bil-3d`):
det har en egen provsida, som Claude startar, och visas under "Mina byggen" när Claude har gjort en byggd kopia.

## Vad som finns

```
CLAUDE.md        vad Pontus Claude får veta: vem han är, hur man pratar med honom, vem som bestämmer vad
om-ladan.md      dina beslut med datum, Claudes val, vad som är provat och vad som är öppet
docs\            skalen, frågorna, hur det körs (för Claude), misstagen från dina spel
grund\           det alla byggen delar
skal\            de förberedda skalen
verktyg\         nytt bygge, kontrollerna, provsidan
byggen\          Pontus byggen
```

## När något här borde ändras

Lådan är din mall omskriven. Lär vi oss något här som skulle hjälpa vilket spel som helst, hör det hemma i
`2D_Game_Template` också. Ändringar i själva lådan skrivs upp i `om-ladan.md`.
