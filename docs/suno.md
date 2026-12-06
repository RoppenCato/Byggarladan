# Suno: vad lådan kan göra med Pontus musik

Pontus gör musik i Suno. Den här sidan säger vad som går att bygga med hans låtar, och hur du hjälper honom med Suno
**om han vill det** (Robin, 2026-12-06: "Lägg ideer om Suno som en del av det som man kan göra med hans paket.
Utveckla lösningar om du har några, OM han skulle vilja anväönda claude till suno"). Musiken är hans. Föreslå, tvinga
inte: han kan lika gärna göra allt i Suno själv och bara ge dig en färdig fil.

Allt om Suno här är läst på Sunos egna sidor 2026-12-06. Suno ändrar ofta priser och regler. **Läs deras sidor igen
innan du lovar något om pengar, nedladdningar eller rättigheter** (länkarna står sist).

## Vad som går att göra

| Idé | Vad Pontus får | Hur | Finns det? |
| --- | --- | --- | --- |
| **En låt i ett spel** | Hans låt spelas i spelet, med en siffra för hur stark den är. | Filen i byggets `musik\`, namnet i `src\rules.js` under `music`. | Ja, i de små spelskalen. |
| **Min musik** | En egen sida med hans låtar och en spelare. | Skalet `hemsida`. | Ja. |
| **Länk i stället för fil** | Låtar han inte har laddat ner finns ändå med på sidan, som länkar till Suno. Det kostar ingen nedladdning. | Länkdelen i skalet `hemsida`: låtens namn och dess länk hos Suno. | Ja. |
| **Text och stil till en ny låt** | Tre färdiga förslag att klistra in i Suno. | Färdigheten `suno-lat` (`.claude\skills\suno-lat\`). | Ja. |
| **Låtboken** | Förslagen och varje låt uppskrivna: text, stil, länk, vad han tyckte. Ni kan fortsätta, och göra "en till som den", i en senare chatt. | Mappen `latar\`, som du sköter. | Ja. |
| **Koll på nedladdningarna** | "Du har laddat ner 3 av 20 den här månaden." | Du räknar låtfilerna i `latar\` som har ett datum på raden "Nedladdad". | Ja, så långt du har skrivit upp dem. |
| **Låtar direkt från chatten** | Han säger vad han vill ha. Du gör låten i hans Suno. Han lyssnar i Suno-appen och väljer. | Sunos koppling till Claude, se nedan. | Kräver att Suno är kopplat. Inte provat. |
| **Bilradio** | Hans låtar som radio i körspelet. | Skalet `bil-3d`: platsen finns (`sound.song`), spelaren är inte byggd. Se byggets `EXPAND.md`, "Music". | Inte byggt. En del för sig. |
| **Staplar som rör sig med musiken** | Något som rör sig i takt på hans musiksida. | Byggs i kod, i webbläsaren. Ingen ny fil från Suno behövs. | Inte byggt. Litet. |
| **Texten i takt** | Texten rullar medan låten spelar. | Du kan inte höra takten. Han trycker en gång för varje rad medan låten går, och det sparas. | Inte byggt. |
| **Omslag** | En bild till varje låt. | Du ritar tre förslag i kod. Suno kan också göra bilder (betalabonnemang). | Ritas när han ber om det. |
| **Ljud från Suno** | Ljudeffekter och korta slingor från Suno i stället för dem du gör i kod. | Sunos "Sounds" (på prov hos Suno). | Inte provat. Okänt om de räknas som nedladdningar. |
| **Ett spel i takt med låten** | Saker händer på slagen i hans låt. | Takten får mätas i kod eller tryckas in av honom. | Inte byggt. Svårt att få bra: säg det rakt. |

När han pratar om musik: nämn **en** idé som passar det han håller på med, i en mening. Aldrig hela listan och inte
varje gång. Inte i samma svar som tre låtförslag, och inte medan ni ändrar i en låt: vänta tills han är nöjd med den.

## Det som gäller hos Suno (läst 2026-12-06)

| | Gratis | Pro | Premier |
| --- | --- | --- | --- |
| Pris | 0 | 10 dollar i månaden | 30 dollar i månaden |
| Poäng | 50 om dagen | 2 500 i månaden | 10 000 i månaden |
| Nedladdningar | högst 7 totalt, och bara för konton från före 3 september 2026 | 20 låtar i månaden | 60 låtar i månaden |
| Får låtarna tjäna pengar? | Nej. Bara eget bruk. | Ja, om låten är nedladdad medan han betalar. | Samma som Pro. |

- **En omgång ger två låtar och kostar 10 poäng.** En låt kan bli upp till 8 minuter.
- **En låt är en nedladdning,** hur många sorters filer han än hämtar av den. Det som inte används en månad följer inte
  med till nästa. Fler går att köpa: det är hans pengar och hans beslut.
- **Gratislåtar blir inte fria i efterhand** om han börjar betala.
- **Nya låtar syns bara för den som har länken** ("Link Only"), tills han själv gör dem öppna.
- **Förbjudet i Sunos villkor:** robotar som klickar runt på suno.com eller hämtar saker därifrån, och att spela in
  eller på annat sätt kopiera ljudet förbi Sunos egen nedladdning.

Det här vet du inte, så fråga: **vilket abonnemang han har.** Fråga första gången musik ska in i ett bygge.

## Så räcker nedladdningarna

1. Han lyssnar och väljer **i Suno**. Där kostar det inget att lyssna.
2. Han laddar bara ner den låt som ska in i ett bygge. Aldrig "båda för säkerhets skull".
3. En låt som bara ska visas upp får en länk till Suno i stället för en fil.
4. Skriv upp varje nedladdning i låtens fil i `latar\` (raden "Nedladdad"). Säg hur många som är kvar när han ska
   ladda ner, så långt du vet: "enligt det jag har skrivit upp".
5. Byter ni låt i ett spel: fråga först om den nya är värd en nedladdning.

## Utan koppling: han klistrar in själv

Så här fungerar det alltid, vilket abonnemang han än har.

1. Du skriver tre förslag med färdigheten `suno-lat`: namn, stil och text. Du skriver upp dem i `latar\forslag\`.
2. Han öppnar Suno, väljer **Create** och sedan **Custom** högst upp. Texten ska i rutan **Lyrics**, stilen i
   **Styles**, namnet i **Title**. Sedan **Create**. Ska låten vara utan sång slår han på **Instrumental**.
   Han kan Suno: säg det på en rad, och ta det ett steg i taget bara om han ber om det.
3. Suno gör två låtar av varje förslag han provar, och varje försök drar av hans poäng. Han lyssnar och säger vilken
   han vill ha, eller vad som är fel.
4. Vill han ändra: du skriver om stilen eller texten och säger vad du ändrade, en sak i taget. Ett nytt försök ger
   två nya låtar och drar poäng. Den han tyckte om finns kvar i Suno, men de nya kan låta annorlunda på fler sätt än
   det ni ändrade: säg det. I Suno finns också **Extend** (gör låten längre), **Cover** (samma låt i en annan stil)
   och, med betalabonnemang, **Replace Section** (byt en bit). Du har inte provat dem. Säg vad de heter. Han kan Suno
   bättre än du.
5. Den han väljer laddar han ner: de tre prickarna vid låten, sedan **Download**, sedan MP3. Säg sedan steg för steg
   var filen ska ligga (byggets `musik\`).
6. Du skriver upp låten i `latar\`, och i förslagsfilen vilket av de tre han tog.

Du har inte sett Sunos skärm. Knapparna ovan är som Sunos hjälpsidor beskriver dem. Ser hans skärm annorlunda ut:
fråga vad han ser, och gissa inte.

## Med koppling: du gör låten i hans Suno

Suno har en egen koppling till Claude. Den finns för alla abonnemang, också gratis. Låtarna du gör hamnar i hans
Suno-bibliotek och drar av hans poäng, precis som när han gör dem själv.

**Är Suno kopplat?** Titta bland dina verktyg efter några med Suno i namnet. Finns inga är det inte kopplat.

**Är det inte kopplat: säg en gång att det går.** Inte i svaret med de första förslagen, och inte medan ni ändrar i
en låt. Säg det när han är nöjd med en låt ni har gjort ihop, eller när han frågar om du kan göra låten åt honom:
"Det går att koppla Suno till mig. Då gör jag låten direkt i ditt Suno, och du slipper klistra in. Det drar av dina
poäng hos Suno. Det är en sak att be Robin om hjälp med." Skriv i `latar\min-stil.md` att du har sagt det, och vad
han svarade. Sa han nej: ta inte upp det igen.

Vill han: det här behöver Robin veta, i två rader. "Pontus vill koppla Suno till Claude. Stegen står i lådans
`README.md`, under 'Om Pontus vill använda Claude till Suno'. Han loggar in med sitt eget Suno-konto."

**När det är kopplat:**

- **Fråga före varje omgång.** "Ska jag göra den? Det kostar 10 av dina poäng och ger två låtar." Poängen är hans.
- Visa texten och stilen först, som utan koppling. Gör inte en låt han inte har sett texten till.
- Säg efteråt vad den heter, så att han hittar den i Suno-appen. Han lyssnar. Du kan inte höra.
- Du får titta i hans bibliotek för att hitta en låt han pratar om, och skriva upp den i `latar\`.
- **Rör inte utan att han ber om just det:** om en låt är öppen för alla eller bara för den som har länken, hans
  spellistor, att ta bort något. **Rör aldrig:** hans abonnemang, och köp av poäng eller nedladdningar. Det gör han själv.
- Filen till ett bygge laddar han ändå ner själv, på Sunos vanliga sätt. Om kopplingen kan lämna över en fil vet
  ingen än: Sunos sidor säger inget om det.

Enligt Suno kan kopplingen också göra covers och förlängningar, dela upp en låt i stämmor, göra ljudeffekter och
bilder, och läsa av en låt ("analyze"). Inget av det är provat här. Prova i liten skala och säg vad du ser.

## Det du aldrig gör

- Styr aldrig suno.com genom att klicka i webbläsaren åt honom. Det är robotar, och det förbjuder Suno. Kopplingen är
  den väg Suno själva har gjort.
- Spela aldrig in en låt och hämta den aldrig på något annat sätt än Sunos egen nedladdning.
- Skriv aldrig ett artistnamn eller ett bandnamn i en stil. Beskriv hur det låter.
- Lova aldrig vad en låt får användas till. Säg vad Sunos sidor säger, och att abonnemanget avgör.
- Lägg aldrig hans musik på en öppen adress utan att han har bett om det och ni har pratat om abonnemanget
  (se "Lägga ut" i `CLAUDE.md`).

## Sunos sidor

- Kopplingen: https://suno.com/mcp och https://help.suno.com/en/articles/14551361
- Så kopplas den: https://help.suno.com/en/articles/14551425
- Priser och abonnemang: https://suno.com/pricing
- Nedladdningar: https://help.suno.com/en/articles/13926209 och https://help.suno.com/en/articles/13926145
- Vad låtarna får användas till: https://help.suno.com/en/articles/9601665 (betalda) och
  https://help.suno.com/en/articles/9601601 (gratis)
- Göra en låt med egen text: https://help.suno.com/en/articles/2415873
- Ladda ner: https://help.suno.com/en/articles/2409921
- Villkoren: https://suno.com/terms
