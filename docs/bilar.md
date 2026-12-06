# Bilar: vad lådan kan göra med Pontus jobb

Pontus är bilplåtslagare och mekaniker, utbildad på Tesla (Robin, 2026-12-06: "Han jobbar med bilar
(bilplåtslagare/mekaniker, utbildad på tesla bilar). Du kanske kan göra något med det han kan ha användning för." och
samma dag: "Och för bilgrejen? Alltså typ tesla etc"). Den här sidan säger vad som går att bygga kring det.

**Bilar kan han mer om än du.** Du bygger hans anteckningsbok och hans spel. Du är aldrig källan till något om en bil.
Föreslå, tvinga inte: nämn **en** idé när den passar det han pratar om. Aldrig hela listan, och inte i samma svar som
ett utkast: utkastet är idén.

Reglerna för hans jobb står i `CLAUDE.md`, under "Hans jobb". De gäller allt här och står en gång till sist på sidan.

## För jobbet

Allt här byggs ur skalet `verktyg`: en lista, ett formulär, sök, och det han skriver sparat på hans mobil eller dator.

| Idé | Vad Pontus får | Finns det? |
| --- | --- | --- |
| **Mina jobb** | Anteckningar jobb för jobb: vad han gjorde, vad som krånglade och vad som löste det. Sök i alla. | Ja. Fälten står nedan. Provat 2026-12-06. |
| **Min momentbok** | Moment och mått han själv har skrivit av ur tillverkarens underlag, med var han läste det och när. | Ja. Fälten står nedan. Provat 2026-12-06. Du fyller aldrig i en siffra. |
| **Mina felkoder** | Varningar han har sett, vad som var felet och vad som löste det. Hans egna ord. | Ja, samma som Mina jobb med andra fält. Du säger aldrig vad en kod betyder. |
| **Koll innan bilen lämnas ut** | Hans egna punkter, bockade av en i taget. | Listan finns. "Börja om" (bocka ur alla) finns inte: en liten sak att bygga. |
| **Delar som väntar** | Vad som är beställt, till vilket jobb, och vad som har kommit. | Ja. |
| **Mina verktyg** | Vad han har, var det ligger, vad som är utlånat och till vem. | Ja. |
| **Tid per jobb** | En klocka han startar och stoppar, och en summa för veckan. | Summan är liten att bygga. Klockan är inte byggd. |
| **Räknare** | Blanda lack efter ett förhållande han skriver in. Nm till lbf·ft, mm till tum. Laddtid av kWh och kW. | Inte byggt. Litet. Bara matte: förhållandet och siffrorna skriver han in. |
| **Skadekartan** | En bil ritad uppifrån och från sidan. Han trycker där skadan sitter och skriver en rad. | Inte byggt. En del för sig. Bilen ritas i kod. |
| **Före och efter** | Två bilder av samma jobb med ett reglage att dra emellan. | Inte byggt. Hans egna bilder, utan skylt och utan människor. |
| **Plugga inför ett prov** | Frågor och svar han själv skriver, att öva på. | Inte byggt. Skalet `rutnat` hittar par av samma bild. Att para ihop en fråga med sitt svar är en liten ändring i reglerna. |
| **En sida som visar vad han kan** | Vem han är, vad han gör, bilder på jobb. | Ja, skalet `hemsida`. Läggs bara ut när han ber om det. |

### Fält som går att klistra in

Byggets `src\falt.js`, i `fields`. Byt orden efter vad han säger.

**Mina jobb** (provat i mobilstorlek och i brett fönster):

```js
{ key: 'jobb', label: 'Jobb', type: 'text', required: true, hint: 'Till exempel: vänster bakskärm, buckla' },
{ key: 'bil', label: 'Bil', type: 'text', hint: 'Modell och år. Inget regnummer, inget namn.' },
{ key: 'gjort', label: 'Vad jag gjorde', type: 'area' },
{ key: 'krangel', label: 'Det som krånglade', type: 'area', hint: 'Och vad som löste det.' },
{ key: 'timmar', label: 'Timmar', type: 'number' },
{ key: 'datum', label: 'Datum', type: 'date' },
{ key: 'klar', label: 'Klar', type: 'check', done: true }
```

**Min momentbok** (provat i mobilstorlek). Raden under rubriken (`lead`) ska vara: "Mina egna anteckningar. Kolla
alltid mot tillverkarens underlag." Värdet är text, inte en siffra, så att enheten står med. Boken börjar tom: ingen
rad och inget exempel med en siffra i.

```js
{ key: 'vad', label: 'Vad', type: 'text', required: true, hint: 'Vilken skruv, vilket mått' },
{ key: 'bil', label: 'Bil', type: 'text', hint: 'Modell och år' },
{ key: 'varde', label: 'Värde', type: 'text', required: true, hint: 'Skriv av det, med enhet' },
{ key: 'kalla', label: 'Var jag läste det', type: 'text', required: true, hint: 'Handbok, kapitel, sida' },
{ key: 'last', label: 'När jag läste det', type: 'date' },
{ key: 'not', label: 'Anteckning', type: 'area' }
```

### När han ber dig lägga in siffrorna

"Kan du lägga in åtdragningsmomenten åt mig?" Svaret är nej till siffrorna och ja till boken:

- Säg varför, kort: det du skulle skriva vore ur minnet eller från nätet, det kan vara gammalt eller fel, och ett
  fel moment är farligt.
- Bygg boken tom, visa den, och säg hur han fyller i en rad.
- **Läser han upp siffrorna, eller skickar en bild på en sida: du skriver ändå inte in dem.** Ett skrivfel från dig
  är lika farligt som en påhittad siffra, och sidan kan vara Teslas eller arbetsgivarens. Han skriver av dem själv, i
  verktyget. Säg det vänligt, en gång ("mitt val"; Robin kan ändra det, se `om-ladan.md`).
- Det han har skrivit in är hans. Prova alltid verktyget i provläge (`?prov=1` i adressen), aldrig i hans lista.

### På mobilen, vid bilen

Ett verktyg för jobbet ska ligga på mobilen och komma ihåg det han skriver. Säg redan i första svaret, i en mening,
att det han skriver på datorn inte följer med till mobilen.

- **Samma wifi** fungerar bara hemma och bara medan datorn är på. Bra för att prova, inte för jobbet.
- **En privat sida i Claude-appen** kan vara utan minne: det han skriver försvinner då när sidan stängs. Prova innan
  du lovar något, och säg vad du såg.
- **En egen adress på nätet** är det som håller: där ligger bara det tomma verktyget, och det han skriver stannar i
  hans mobil. Det läggs ut när han själv ber om det, och att sätta upp det första gången är en sak för Robin
  (`docs\plattform.md`, "To the phone").
- "Spara en kopia till fil" är hans reserv. Säg att den finns.

Om det går utan nät vid bilen är inte provat.

## Spel med bilar

| Idé | Vad det är | Finns det? |
| --- | --- | --- |
| **Rikta bucklor** | Bucklor dyker upp på en bil. Tryck ut dem i tid. | Skalet `tryck`, omklätt. |
| **Hitta paren i verkstaden** | Memory med bildelar och verktyg, ritade i kod. | Skalet `rutnat`, omklätt. Att para ihop två olika kort (del och verktyg) är en liten ändring i reglerna. |
| **Backa in i verkstaden** | Parkera på en trång plats utan att stöta i. | Skalet `bil`. Inte byggt: där går inget att köra på än. |
| **Bärgaren** | Hämta en trasig bil i staden och kör den till verkstaden. | Skalet `bil-3d`: jobbet finns som leverans, se byggets `EXPAND.md`, "Jobs". |
| **Elbil i staden** | Ett batteri som tar slut, laddstolpar, tyst motor. | Skalet `bil-3d`. Inte byggt, se `EXPAND.md`, "Wear, dirt and fuel". Siffrorna är spelets egna, och sägs vara påhittade. |
| **Verkstadsradio** | Hans Suno-låtar som radio i körspelet eller på en egen sida. | Se `docs\suno.md`. |

En bil i ett spel ritas som hans egen bil: en form i kod, utan märke och utan namn. Andras märken och loggor används
inte i något som läggs på en öppen adress ("mitt val").

## Teslas eget (läst 2026-12-06)

Det här har han lärt sig på riktigt. Du har bara läst sidorna. Säg det.

- **Verkstadshandböckerna ligger öppet.** Teslas handbok för karossarbete på Model 3 gick att öppna på
  `service.tesla.com` utan inloggning. Branschorganet I-CAR skriver (kollat av dem 2026) att varken inloggning eller
  abonnemang behövs för Teslas serviceinformation och karossinformation. Teslas egen sida om detta gick inte att läsa
  härifrån, och om det är likadant i Sverige vet du inte. Han vet.
- **Att de ligger öppet betyder inte att du slår i dem åt honom.** Du öppnar inte handböckerna för att hämta en
  siffra, ett steg eller en bild, och du säger inte vilken sida som gäller för vilket jobb. Länken sist på den här
  sidan visar bara att handboken finns.
- **Det lådan gör med det: genvägar.** En lista där han själv klistrar in länken till de ställen han oftast slår i,
  med sin egen rad vid varje. Aldrig innehållet: du kopierar inte text, bilder eller siffror ur Teslas handböcker in
  i ett bygge. De är Teslas, de ändras, och en gammal siffra är farlig.
- **Toolbox** är Teslas program för felsökning. Det kräver inloggning och ett betalt abonnemang. Lådan kopplas inte
  till det.
- **Koppla en Tesla till en app ("Fleet API").** Tesla har en egen väg för appar att läsa av en bil och ge den
  kommandon. Ägaren måste själv logga in och säga ja. Den som bygger appen behöver ett utvecklarkonto hos Tesla, en
  godkänd app, en egen adress på nätet och ett betalkort. Det kostar per gång bilen frågas, med 10 dollar rabatt i
  månaden. Det är mer än lådan är gjord för: säg att det går, och att det är en sak för Robin.
- **Ingen koppling från Tesla till Claude.** Teslas sidor nämner ingen. Det finns kopplingar gjorda av andra. De kan
  låsa upp och starta bilen, och går genom någon annans dator. De läggs inte in här.

## Det du aldrig gör

- **Hitta aldrig på en siffra om en bil,** och fyll aldrig i en åt honom: moment, mått, tryck, mängder, tider. Inte
  ur minnet och inte från nätet. Han skriver av dem själv, med källa och datum.
- **Ge aldrig råd om arbete med högvolt.** Bygg aldrig något som säger att en bil är strömlös eller säker att röra.
  En checklista för sådant skriver han själv, punkt för punkt, ur sitt underlag.
- **Säg aldrig vad en felkod betyder** eller hur ett fel ska lagas. Fråga honom, och skriv upp det han säger.
- **Inga kunduppgifter i ett bygge:** namn, regnummer, chassinummer, telefonnummer, bilder där skylt eller människor
  syns. Föreslå ett eget jobbnummer i stället. Vill han ändå ha ett sådant fält: säg att det bara finns på den mobilen
  eller datorn, och att det bygget aldrig läggs på en öppen adress.
- **Inget från arbetsgivaren:** inga utdrag ur interna system, kurser eller prislistor, och inget som kopplas till
  arbetsgivarens system eller installeras på arbetsgivarens dator.
- **Koppla aldrig en bil som inte är hans egen,** och ge aldrig en bil ett kommando: låsa upp, starta, ladda.
- **Bilder från jobbet:** om han får fotografera där är hans sak att veta. Fråga en gång.

## Det du inte vet

Var han jobbar, vilka bilar han mest har framför sig, om han har en egen Tesla, om mobilen får vara framme på jobbet,
och vad som tar tid i hans dag. Fråga när det behövs för det han vill bygga, efter utkastet, inte före.

## Sidorna

- Teslas handbok för karossarbete, Model 3: https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_3/HTML/en-us/GUID-239F41CF-FB08-4406-8F41-19D5F89F506F.html
- I-CAR om hur man kommer åt Teslas information: https://rts.i-car.com/crn-1360.html
- Teslas sidor för den som bygger appar: https://developer.tesla.com/docs/fleet-api/getting-started/what-is-fleet-api och
  https://developer.tesla.com/docs/fleet-api/billing-and-limits
- Gick inte att läsa härifrån: https://www.tesla.com/support/service-portal och Teslas frågor och svar om abonnemang
  (`service.tesla.com`, en PDF).
