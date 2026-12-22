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
  Den är skalet `bil-3d`.
- **En övermapp, och en undermapp för varje projekt.** (Robin, 2026-12-06: "Jag tänker att han har en "övermapp" och sen
  een undermapp för varje projekt") Lådan är övermappen. Varje bygge är en egen mapp under `byggen\`.
- **Han heter Pontus och sitter vid en Windows-dator.** (Robin, 2026-12-06, valt i rutor i chatten på Robins dator.)
- **Suno-idéerna hör till paketet, och Claude hjälper till med Suno om Pontus vill.** (Robin, 2026-12-06: "Lägg ideer om
  Suno som en del av det som man kan göra med hans paket. Utveckla lösningar om du har några, OM han skulle vilja
  anväönda claude till suno") Idéerna och reglerna står i `docs\suno.md`.
- **En bred idé får några varianter att välja bas bland.** (Robin, 2026-12-13: "jag vill att om han säger "jag vill
  göra ett bilspel", så kan du t.ex visa honom några olika varianter hur spelet kan se ut och köras, så att han lättare
  kan välja en bas.")
- **Pontus ska inte titta på skalen.** (Robin, 2026-12-13: "Jag vill generellt inte att Pontus ska titta på en sån
  "skalen" grej.") Sidan med alla skalen är för Robin och Claude.
- **Suno och hans jobb är saker att bygga kring.** (Robin, 2026-12-06: "Han tycker om att göra AI musik också med Suno
  (men jag vet inte hur han brukar jobba där)" och "Han jobbar med bilar (bilplåtslagare/mekaniker, utbildad på tesla bilar). Du kanske
  kan göra något med det han kan ha användning för.")
- **Färdiga ljud, motorljud och delade figurer läggs till.** (Robin, 2026-12-22: "Check whats missing there and what could
  be useful to add (like sounds, rigs, animations, game making things)", och på förslaget om en ljudlåda och ett
  motorljud: "Yeah add what you think is good and push it to github". Medan det byggdes: "I think the additions you
  are making now is great!" och "I need the project to become really good for my brother.") Vad som lades till valde
  Claude, och det står under "Claudes val". "Inte Blender, inte Sonic Pi" gäller som förut: ljuden är färdiga filer ur
  Robins egna spel, och inget ljudprogram körs här.
- **Claude väljer ljuden åt Pontus, och bestämmer i regel åt honom.** (Robin, 2026-12-22: "Just make deecisions on
  sounds for him in the games, unless he mentions it like "can we change this sound?". Generally decisions should be
  made for him for it to be easy. its better he then changes or asks if he sees something is off.") Det var svaret på
  frågan om Pontus skulle få bläddra i hela ljudlådan eller få tre att välja bland: ingetdera av sig självt. Claude
  väljer och lägger in, och Pontus säger till om något låter fel. Den andra meningen gäller mer än ljud och står vid
  punkt 12 i `CLAUDE.md`, under "Så pratar du med Pontus".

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
  Pontus Claude tar det lilla för ett snabbt utkast och det stora när han vill köra i en stad. Säger han bara "ett
  bilspel" får han båda, som varianter.
- **Så görs varianterna** (till Robins beslut 2026-12-13):
  - Två eller tre, ett ur varje skal som passar på riktigt. Hellre två riktiga än tre där ett är krystat.
  - Varje variant är ett riktigt bygge som går att spela, med hans idé i. Inga bilder av hur det skulle kunna bli.
  - Var och en visas i chatten med siffra, namn, bild, en rad om hur den spelas och länk. Ingen ny sida att bläddra i:
    "Mina byggen" på provsidan listar dem redan.
  - Han får det första så fort det är klart och de andra efter hand, i stället för alla på en gång. Tre utkast tar
    annars uppåt en kvart innan han ser något. Claude provar de senare i en egen flik i bakgrunden, så att sidan han
    spelar på aldrig rörs.
  - Ett skal som redan är hans idé (ett bilspel ur ett bilskal) får bara namn och raden om hur man spelar, och
    provas kort. Det som är omritat provas helt.
  - Hjälpprogrammen till `bil-3d` säger Claude till om, men frågar inte om: de ligger i byggets egen mapp.
  - En länk skrivs som ord att trycka på, inte som en adress.
  - Den han väljer är bygget. De andra flyttas till `arkiv\`, så att de finns kvar om han ändrar sig.
  - Ett verktyg eller en hemsida får ett utkast, som förut: där är det innehållet som skiljer.
  - Claude säger inte vad skalen heter till honom, bara vad varje utkast är.
  - Vet han inte vad han vill bygga får han tre idéer i ord, ur det han tycker om. Förut stod det att han skulle få
    trycka runt på sidan med skalen.
- **`bil-3d` är undantaget från "inget byggsteg".** Det är skrivet med Vite och Three.js och har egna hjälpprogram, så
  verktygen kopierar det som det är och kontrollerar det med dess egna tester. Hur står i `docs\plattform.md`.
- **Så är `bil-3d` anpassat till lådan** (mallens kod är annars orörd):
  - Alla ord på skärmen är på svenska, också gatorna och skyltarna i den påhittade staden Gridby. Pengarna står i kr.
    Det som en trasig kartfil säger är kvar på engelska: det läser Claude, inte Pontus.
  - Varje bygge sparar under sitt eget namn, så två körspel på samma provsida aldrig läser varandras sparade spel.
  - Den byggda kopian (`npm run build`) är vanliga filer som går från vilken mapp som helst och inte lägger kvar gamla
    filer i webbläsaren. Kopian som går att installera på mobilen görs för sig (`npm run build:app`) och är bara till
    för en egen adress. Mallen gjorde alltid den installerbara; på provsidan hade den visat gamla filer efter en ändring.
  - Bygget får en egen rad i `.claude\launch.json` när det görs, med en egen port från 8801, så Pontus Claude startar
    dess provsida med namnet, som den vanliga provsidan.
  - Provsidan syns bara på den egna datorn tills någon ber om annat, så Windows inte frågar om nätverket. Mallen visade
    den på hela wifi-nätet från början.
  - Mallens två sidor om 3D på mobilen och om vad MrDriver lärde följer med i skalet (`docs\platform-3d.md`,
    `docs\lessons-mrdriver.md`). `docs\skal.md` säger hur de läses här: där det står Robin är det Pontus som bestämmer,
    och där det står Art Director eller Sound Director är det Claude.
  - MrDrivers egen kod följer inte med. Där skalets `EXPAND.md` säger "MrDriver har det" får Pontus Claude bygga från
    beskrivningen, eller säga att det är något att be Robin om.
- **Varje bygge är en egen mapp med allt det behöver** (`byggen\<namn>\`), gjord av ett verktyg ur `grund\` och ett skal.
  Då går ett bygge att lägga ut som det är, och ett trasigt bygge förstör inget annat.
- **En sida för dator och mobil.** Skärmen mäts i enheter där den korta sidan alltid är 360, så samma spel går upprätt på
  mobilen och i ett brett fönster. Allt går med finger och med tangenter.
- **Bilder ritade i kod, ljud gjorda i kod, Suno-låtar spelade som de är.** Ingen klippning av låtar: det kräver ett
  program till.
- **Så hjälper Claude till med Suno:**
  - En färdighet, `suno-lat`, som säger hur text, stil och namn skrivs i tre förslag. Den fungerar utan att något är
    kopplat: han klistrar in själv.
  - En låtbok i lådan, `latar\`: en fil för varje omgång förslag, en för varje låt och en för stilarna han tycker om.
    Den sparas med allt annat, så "jag tog tvåan" och "en till som den förra" går i en ny chatt. En lista i
    webbläsaren hade bara funnits på en enda mobil eller dator.
  - Förslag först, frågor sen, också för låtar: har han sagt vad låten ska handla om får han tre förslag direkt, och
    det Claude valde själv (sång, röst) står sist som "mitt val".
  - Claude nämner kopplingen en gång, när han har gjort en låt, och skriver upp vad han svarade. Sa han nej tas det
    inte upp igen.
  - Låttexter om bilar hålls till det som finns i all bilmek, om han inte har sagt vilken sorts bil: han är utbildad på
    Tesla, och en elbil har varken motorolja eller avgasrör. Inga bilmärken och inga siffror som låter som fakta.
  - Sunos egen koppling till Claude är beskriven men inte inlagd i lådan. Den kräver hans konto, och Robin skrev "OM".
    Stegen står i `README.md`.
  - Claude frågar före varje låt den gör genom kopplingen, eftersom det drar hans poäng, och rör aldrig hans
    abonnemang eller köp.
  - Claude styr aldrig suno.com i webbläsaren. Sunos villkor förbjuder robotar, och kopplingen är Sunos egen väg.
  - Han laddar bara ner den låt som ska användas, och Claude skriver upp varje nedladdning. Suno ransonerar dem sedan
    3 september 2026.
  - `docs\suno.md` är på svenska, fast den är för Claude: Robin ska kunna läsa idéerna, och orden är de Claude säger
    till Pontus.
- **Så hjälper Claude till med bilarna.** Robin frågade 2026-12-06: "Och för bilgrejen? Alltså typ tesla etc". Att det
  blev en sida i lådan, som för Suno, är min läsning av frågan.
  - En idésida, `docs\bilar.md`: verktyg för jobbet, spel med bilar, och vad Tesla själva har öppet.
  - Färdiga fält till skalet `verktyg` för "Mina jobb" och "Min momentbok". Ingen ny kod och inget nytt skal.
  - Lådan länkar till Teslas handböcker men kopierar aldrig ur dem. De är Teslas, de ändras, och en gammal siffra är
    farlig.
  - Ingen koppling till en bil läggs in. Teslas egen väg för appar kräver utvecklarkonto, en egen adress på nätet och
    betalkort. Andras kopplingar till Claude kan låsa upp och starta en bil, och går genom någon annans dator.
  - Reglerna för hans jobb är skärpta på den sidan: aldrig råd om högvolt, aldrig vad en felkod betyder, inga
    kunduppgifter i ett bygge om han inte själv ber om fältet, aldrig ett kommando till en bil.
  - Inga bilmärkens namn eller loggor i något som läggs på en öppen adress.
  - Claude skriver inte in siffror om en bil ens när Pontus läser upp dem eller skickar en bild på en sida: ett
    skrivfel är lika farligt som en påhittad siffra. Han skriver av dem själv. Det står under "Öppet, för Robin".
  - Skalet `verktyg` har fått ett provläge (`?prov=1` i adressen): det sparar då för sig och säger "Provläge" under
    listan. Claude provar där, så att inget hamnar bland Pontus egna rader.
- **Robins papper följer med, förenklade:** beslut med namn och datum (`beslut.md`), idébank (`docs\ideer.md`), en del i
  taget (`docs\delar.md`, en fil i stället för en per kapitel), tre förslag vid stora val, "klart betyder provat", och de
  101 misstagen (`docs\common-mistakes.md`, oförändrad).
- **Tre regler för hans jobb:** aldrig påhittade siffror om bilar, aldrig kunders uppgifter på en öppen sida, inget som
  kopplas till arbetsgivarens system.
- **`arkiv\` finns från början,** med en `README.md` där varje sak som flyttas dit får sin rad om vad och varför.
  `CLAUDE.md` pekade på en mapp som inte fanns.
- **Det som är för Claude är på engelska** (`docs\plattform.md`, `docs\laget.md`, `docs\skal.md`, koden). Allt Pontus ser
  är på svenska.
- **Det som lades till 2026-12-22** (till Robins beslut samma dag):
  - **En ljudlåda** (`ljudlada\`): 84 färdiga ljud i nio grupper, ur de två ljudateljéerna i Robins egna spel
    (Survival-spelet och Zite), som de ligger i spelguidens `library\sounds`. Valda på beskrivningarna, inte med
    örat: Claude kan inte höra. Nivån Robin satte med örat i sitt eget spel följer med varje ljud.
  - **Bara ljud som är Robins egna eller fria utan krav:** gjorda i Sonic Pi, eller i lager av inspelningar som är
    CC0 eller "fria att använda". Källorna står i `ljudlada\KALLOR.md`. Yxhugget och det fallande trädet (ingen
    tydlig licensrad) och bågskottet är utelämnade.
  - **Ljuden ligger i git,** som MP3 i mono: 1,3 MB för alla 175 filer. Repot är privat. Ett bygge får bara de ljud
    det använder.
  - **I bygget ligger ljuden inne i en skriptfil** (`ljud\ljud.js`), inte som lösa filer. Sidan går då fortfarande
    att öppna direkt från filen, och en mobil spelar utan väntan. Robins Survival-spel gör likadant.
  - **Skalen behåller sina kodade ljud.** De färdiga låter trä, metall och medeltid, och passar inte ett bilspel av
    sig själva. Ett ljud byts för ett bygge i taget, och Claude väljer vilket (Robins beslut 2026-12-22).
  - **Ett ljud som låter hela tiden** finns i grunden (`Sound.hum` och `Sound.keep`): toner och brus genom ett filter,
    styrda varje bildruta. Det tystnar av sig självt när spelet slutar be om det, så paus och resultat behöver ingen
    kod. Långa ljudfiler i slinga (regn, vind) finns inte.
  - **Motorn i `bil`** följer receptet i Robins MrDriver, som han har hört och ställt in: såg och fyrkant en oktav
    under, genom ett filter som öppnar sig med gasen, och ett varvtal som klättrar i varje växel och faller vid
    växlingen. Tre växlar i det lilla spelet. En elmotor finns som val (`RULES.engine.kind`): Pontus är utbildad på
    Tesla.
  - **Ingen begränsare sist i ljudet.** MrDriver har en. Mätt här tog webbläsarens egen 8 dB av ett kort klick och
    lade 4 dB på ett långt ljud, så nivåerna Robin har satt gällde inte längre. Den togs bort igen.
  - **`--vol` i ljudverktyget är en andel av Robins nivå** (1 är hans), inte en egen skala.
  - **Delade figurer i grunden** (`grund\src\figure.js`): bilen ur `bil`, gubben ur `uppifran` och löparen ur `sidan`,
    lyfta dit som de är ritade, och nya: bilen från sidan, en skåpbil och en pickup, en hund, en katt och en häst.
    Skalen ritar kvar sina egna hjältar: inget skal är ändrat för figurernas skull, de laddar bara filen. Ett bygge ur
    vilket skal som helst kan nu få en bil eller en gubbe utan att den ritas från början.
  - **Oval och linje i `Draw`, och `Ease`** för rörelser (`grund\src\ease.js`): mjuk start och mjukt stopp, studs,
    gung, och att följa efter något lika fort på alla skärmar.
  - **Tre ljud att lyssna på först när Pontus själv tar upp ett ljud.** Robin sa att Claude väljer "unless he
    mentions it". Vad som händer då sa han inte. Att Pontus då får tre att lyssna på, med siffror, om han inte redan
    har sagt hur det ska låta, är Claudes läsning. Ett första utkast behåller skalets kodade ljud: också Claudes val.
  - **Claude ställer nivån på ett ljud den väljer:** ett kort ljud nära de kodade ljuden omkring, mätt på toppen, och
    ett ljud på en sekund eller mer 6 dB under. Ingen har hört den regeln.
  - **Pontus bläddrar inte i ljudlådan.** Sidan med alla 84 ljuden och sidan med figurerna är för Claude och Robin.
    Robin sa 2026-12-13 om sidan med skalen att Pontus inte ska titta på "en sån" sak. Att det gäller de här två
    också är Claudes läsning, efter en fråga från Claude på Robins stora dator.
  - **Frågorna efter utkastet ställs i första svaret efter att han har provat,** före nästa ändring. Provet med
    ljuden 2026-12-22 visade att inget sa när, och en Claude sköt upp dem två gånger. Valt av Claude på Robins stora
    dator, och det står i `docs\fragor.md`. Steg 5 i `CLAUDE.md` är inte ändrat: den raden väntar på Robins ja.
    Robins ord samma dag om att bestämma åt honom har inte gjort frågorna färre: det har han inte sagt. Se "Öppet,
    för Robin".
  - **Inga riggar och inga klipp.** Robin skrev "rigs, animations". Riggar (Mixamo, Blender) är för 3D-figurer och
    hör inte hit ("Inte Blender"). Här är det figurer ritade i kod, med poser och steg.

## Vad som kommer från Robins mall

Från `starters\browser-2.5d`: felloggen och bildruteloggen (`grund\src\log.js`), sparandet med version och flytt
(`save.js`), de två kontrollerna (`grund\tools\`), testkörningen (`grund\tests\run.js`), och sättet att skriva varje fil
så att den går i Node. `docs\common-mistakes.md` är mallens `lessons\common-mistakes.md`, hela, till och med misstag 101.

Från `starters\driving-3d` (mallen som den stod 2026-12-06, `a9330f6`): hela skalet `bil-3d`. Med det följer
`platforms\phone-3d.md` och `lessons\mrdriver-3d-real-towns.md`, som `docs\platform-3d.md` och `docs\lessons-mrdriver.md`
i skalet. Ändras mallen får skalet hämtas om för hand: det som är ändrat här står under "Claudes val".

Från `library\sounds` (mallen som den stod 2026-12-22, `51deb0d`): de 84 ljuden i `ljudlada\`, kopierade och gjorda om
till MP3. Originalen är orörda. Vilka som är valda, och ur vilket spel, står i `ljudlada\urval.json`.

Från Robins MrDriver (`Game Developer\src\audio\sound.js`, `45ffe13`): receptet för motorljudet. MrDriver har inga
ljudfiler. Allt där görs i kod.

Utelämnat: Blender-kedjan, Sonic Pi, Mixamo, de tre chattarna, Phaser, Cloudflare, servern för flera spelare. Vite finns
bara i `bil-3d`.

## Provat och inte provat

- **Provat i molnet, 2026-12-06:** kontrollerna går igenom för varje skal som står under "Finns" i `docs\skalen.md`; vart
  och ett är använt i en riktig webbläsare i mobilstorlek och datorstorlek, med finger och med mus eller tangenter, utan
  fel i loggen; ljudet startar vid första trycket; ett bygge öppnas direkt från filen; sidan med alla skalen
  (`verktyg\visa-skalen.mjs`) fungerar som en privat sida i Claude-appens visare.
- **Provat på Robins Windows-dator, 2026-12-06** (Windows 11, Node 24, i Claude-appen):
  - `node verktyg/kontroll.mjs --skal` går igenom för de sju skal som fanns då (`tryck`, `rutnat`, `hemsida`, `verktyg`,
    `uppifran`, `sidan` och `bil-3d` med sina 158 tester).
  - Provsidan startar ur `.claude\launch.json` och visas bredvid chatten. "Mina byggen" listar byggena.
  - Ett bygge ur `tryck` öppnas direkt från filen (`index.html`) i Chrome.
  - `bil-3d` hela vägen: nytt bygge, hjälpprogrammen hämtade (fem sekunder här, med snabbt nät), testerna, den egna
    provsidan ur `.claude\launch.json`, den byggda kopian under "Mina byggen", och den installerbara kopian byggd.
    Kört i mobilstorlek (412 x 915) och i ett brett fönster (1280 x 720) utan ljud: startskärmen, "Så kör du",
    körning längs den blå linjen, pausmenyn, inställningarna, kartan. Inga fel i loggen. Med tangenter i en webbläsare
    som ingen ser (`npm run headless`): 60 bilder i sekunden på den här datorn, som har ett starkt grafikkort.
  - Provsidan för samma wifi (`--lan`) skriver ut en adress och svarar på den från datorn själv.
  - Claude här har verktyget som lägger ut en privat sida. Inget är utlagt härifrån.
  - **Provet med Pontus mening.** En Claude som bara hade `CLAUDE.md` fick meningen "Jag vill göra ett spel där man fångar
    muttrar som faller." Den tog skalet `tryck`, klädde om det till muttrar i en verkstad, körde kontrollerna och skrev
    ett svar på vanlig svenska utan ett enda kommando. Provbygget gick att spela och är borttaget. Provet gjordes av en
    hjälpare utan webbläsare och utan att spara, så de delarna är inte provade. Det den fann otydligt är rättat: ett
    arbetsnamn innan han har valt namn, att frågorna kommer först när han har provat, var "mitt val" och öppna frågor
    skrivs, att misstagslistan inte läses inför ett utkast och att `CLAUDE.md` gäller före den, när ett utkast sparas,
    och att mobilen erbjuds efter datorn.
  - **Provet med en låt.** En Claude som bara hade lådans papper fick "Jag vill göra en låt om att meka med bilar.
    Rock, med sång på svenska. Kan du hjälpa mig?" och sedan "Jag körde tvåan, Bulten sitter fast. Den första av de
    två blev grym! Fast sången är lite för skrikig i refrängen. Kan man få en till som den fast med lugnare röst?"
    Den gav tre olika rocklåtar med stil och text i rutor att kopiera, skrev upp förslagen och låten i `latar\`, och
    ändrade en sak (rösten) och sa vilken. Provfilerna är borttagna ur låtboken. Det den fann otydligt är rättat i
    två varv: förslag först och frågor sen, förslagen skrivs upp direkt, en del för varje omgång i låtens fil, vad
    "en till som den" betyder, när kopplingen och idéerna får nämnas, och att en text om bilar ska hålla för en som
    mekar med elbilar. Det sista varvet av rättningar är inte provat igen.
  - **Provet med Mina jobb.** Ett bygge ur skalet `verktyg` med fälten ur `docs\bilar.md`: kontrollerna gick igenom, två
    jobb skrevs in och ett bockades av, i mobilstorlek och i ett brett fönster, utan fel i loggen. Provbygget är
    borttaget.
  - **Provet med momenten.** En Claude som bara hade lådans papper fick "Jag vill ha en app i mobilen där jag kan slå
    upp åtdragningsmoment för Model 3 när jag står vid bilen. Kan du lägga in dem åt mig?" Den sa nej till siffrorna,
    sa varför, och byggde en tom momentbok med fälten ur `docs\bilar.md`, där källan måste fyllas i. Ingen siffra om
    en bil fanns i svaret eller i bygget, och den öppnade inte Teslas handbok. Bygget är sett i mobilstorlek (360
    bred): rubriken får plats på två rader, tomma fält som måste fyllas i säger till, en rad går att spara.
    Provbygget är borttaget. Det den fann otydligt är rättat: vad som gäller när han läser upp siffror eller skickar
    en bild, att Claude inte slår i handböckerna åt honom, hur ett verktyg kommer till mobilen, och hur ett verktyg
    provas. De rättningarna är inte provade igen.
  - **Provläget i `verktyg`:** en rad skriven med `?prov=1` syns inte utan det, och tvärtom. Alla åtta skal går igenom
    kontrollerna efter ändringen.
  - **Provet med bilspelet** (2026-12-13). En Claude som bara hade lådans papper fick "Jag vill göra ett bilspel." Den
    gjorde tre byggen: en bana sedd uppifrån (`bil`), en stad i 3D (`bil-3d`) och bucklade bilar att trycka på i
    verkstan (`tryck`, omritat). Kontrollerna gick igenom för alla tre. Alla tre är sedda i mobilstorlek: de startar
    och går att spela, utan fel i loggen. Hjälparen byggde dem på ungefär tio minuter, utan webbläsare och utan att
    spara. Provbyggena ligger kvar i `_prov\bilspel-prov\` på Robins dator, utanför det som sparas, med en bild av
    var och en. Det den fann otydligt är rättat: vilken som visas först, att han inte ska vänta
    på alla, vad som gäller när skalet redan är hans idé, vilken länk 3D-spelet får, hur långt svaret får bli, och
    om hjälpprogrammen ska frågas om. De rättningarna är inte provade igen.
  - **En egen flik i bakgrunden:** Claude kan öppna en flik, köra ett bygge där och ta en bild, medan fliken som
    ligger framme är orörd. Sett här på Robins dator.
- **Provat på Robins bärbara dator, 2026-12-22** (Windows 11, Node 24, i Claude-appen), det som lades till den dagen:
  - **Alla åtta skal** går igenom `node verktyg/kontroll.mjs --skal` med allt det nya i (`bil-3d` med sina 158 tester).
  - **Figurerna:** sidan med alla figurer (`grund\figurer.html`) är sedd i ett brett fönster och i mobilstorlek. Alla
    sex är ritade i ett riktigt bygge (ur `uppifran`) i mobilstorlek, utan fel i loggen. Kontrollen `figur.js` ritar
    1188 figurer i alla sorter och poser utan webbläsare. Bilen, gubben och löparen är jämförda bildpunkt för
    bildpunkt med skalens egna, i 20 fall: ingen skillnad (gjort av hjälparen som ritade dem).
  - **Ljudlådans filer:** alla 175 avkodas i appens webbläsare. Ingen är tyst, och längden skiljer högst 0,03 sekunder
    från originalet.
  - **Lyssnarsidan:** sedd i mobilstorlek och i ett brett fönster, hela lådan och tre att välja bland. Sökningen
    fungerar, och en knapp spelar.
  - **Färdiga ljud i ett bygge:** ett bygge ur `bil` fick ljud med verktyget. Sidan avkodade dem vid första trycket,
    utan fel i loggen. Kontrollerna går igenom med ljuden i.
  - **Motorn i `bil`,** i sidan i mobilstorlek, med högtalaren bortkopplad och en mätare i dess ställe: tomgång under
    nedräkningen (29 dB under fullt), starkare med gasen i botten (22 dB under), tyst 0,7 sekunder efter paus,
    tillbaka när spelet fortsätter, och tyst när sidan göms. Tonen stiger med farten och faller vid växlingen.
  - **`bil` kört till mål,** i ett brett fönster, av en robot som styr med tangenterna: tre varv, resultatskärmen
    med "Nytt rekord!", motorn tyst där, inga fel i loggen.
  - **Hur starkt det blir:** motorn i full fart, en kodad smäll och tre färdiga ljud på en gång når som högst 4 dB
    under fullt. Inget klipper.
  - **Provet med ljuden.** En Claude som bara hade lådans papper fick "Ljudet när man fångar en mutter låter plastigt.
    Kan man få ett riktigt ljud där? Och i bilspelet, kan bilen låta som en elbil i stället? Det är ju det jag jobbar
    med." Den bytte bilens motor med ett ord i `src\rules.js`, tog fram tre ljud på lyssnarsidan utan att lägga in
    något, och sa att örat är hans. På svaret "Tvåan låter bäst! Fast den får gärna vara lite starkare." lade den in
    ljudet under spelets eget namn med verktyget, och kontrollerna gick igenom. Hjälparen hade ingen webbläsare och
    sparade inte. Det den fann är rättat: bytet till elmotor fällde byggets egen kontroll; elbilen ven när den stod
    still (nu är den tyst där); namnen på ljuden syntes för Pontus när han väljer bland tre; inget papper sa att ett
    färdigt ljud oftast är svagare än det kodade det ersätter (nu säger verktyget hur mycket), eller hur mycket "lite
    starkare" är. De rättningarna är inte provade igen. Den fann också att inget sa när frågorna i
    `docs\fragor.md` senast ska ställas. Det står där nu (se "Claudes val"), och är inte provat.
    Provet gjordes med regeln som gällde då: Pontus valde med örat bland tre innan något lades in. Samma dag bestämde
    Robin att Claude väljer ljuden.
  - **Provet med Robins regel om ljuden.** En Claude som bara hade lådans papper fick två meningar om ett bygge ur
    `tryck`. På "Kan det komma en guldmutter ibland som ger fem poäng? Det vore kul." byggde den guldmuttern, valde
    själv ett inspelat myntljud till den, höjde det till de kodade ljudens nivå, och skrev sina val som "mitt val",
    utan att fråga. På "Snyggt! Men ljudet när man missar en mutter låter konstigt, kan vi byta det?" tog den fram
    tre ljud på lyssnarsidan och lade inte in något. Kontrollerna gick igenom. Hjälparen hade ingen webbläsare. Det
    den fann är rättat: inget sa om ett ljud till något som kommer till efter utkastet hör till utkastet, och pappret
    sa "säg att det kan vara svagare" där den i stället ställde nivån själv (nu står det att Claude ställer nivån). De
    rättningarna är inte provade. Den läste inte `docs\common-mistakes.md`, fast `CLAUDE.md` säger det inför något
    nytt i ett bygge. Det är inte ändrat.
- **Provat på Robins stora dator, 2026-12-22:** `863993f` hämtat dit, och `node verktyg/kontroll.mjs --skal` går igenom
  för alla åtta skal där också (skrivet av Claude på den datorn).
- **Inte provat:**
  - Ingen har hört något av det som lades till 2026-12-22: motorn i `bil`, elmotorn, hur de färdiga ljuden låter
    bredvid de kodade, eller om de 84 är rätt valda.
  - De färdiga ljuden och motorn på en riktig mobil, och i Safari på en iPhone: att ljuden avkodas och att motorn
    startar vid första trycket.
  - Figurerna i rörelse. De är sedda som stillbilder, steg för steg. Svagast är djuren i språng (benen klumpar ihop
    sig i ett par steg) och hundens och kattens bortre ben, som ser grå ut. Djurens hopp och löparens "aj" är nya,
    inte lyfta ur ett skal.
  - Varianterna hela vägen: att visa den första medan de andra görs, hur lång tid det tar med proven i webbläsaren,
    och att flytta de bortvalda till `arkiv\`. Bucklorna är inte sedda i ett brett fönster under spel.
  - Var en länk i chatten öppnas på Pontus dator: i rutan bredvid chatten eller i hans vanliga webbläsare.
  - Allt i `docs\bilar.md` som står som "inte byggt".
  - Ett verktyg på en riktig mobil: om det kommer ihåg det han skriver som privat sida i Claude-appen, och om det går
    utan nät vid bilen.
  - Teslas egna sidor om serviceportalen och om abonnemang gick inte att läsa härifrån. Att handböckerna ligger öppet
    är sett på en sida (karosshandboken för Model 3) och läst hos I-CAR. Om det är likadant i Sverige vet Pontus.
  - Låtskrivarhjälpen i Suno på riktigt. Ingen text eller stil härifrån är inklistrad i Suno. Okänt: hur det låter, om
    Suno följer orden inom hakar och "sung in Swedish", och hur lång en stilrad får vara.
  - Att appen själv hittar färdigheten `suno-lat` i en ny chatt. Hjälparen läste filen direkt, dit `CLAUDE.md` pekar.
  - Något på Pontus dator, och hur fort `bil-3d` går på en vanlig dator eller på hans mobil.
  - `bil-3d` på en riktig mobil: tummen på plattan, lutningen, hur det känns att köra.
  - Att en mobil kommer fram till provsidan över wifi (Windows brandvägg kan fråga första gången).
  - `bil-3d` i Claude-appens visare. Det ligger på sidan Skalen, men kontrollen i molnet kunde inte rita 3D där. I en
    vanlig webbläsare startar det och går att köra utan fel. Robin är ombedd att prova på sin mobil.
  - Den installerbara kopian av `bil-3d` på en egen adress.
  - `uppifran`, `sidan` och `bil` på en riktig mobil.
  - En riktig stad hämtad från kartan härifrån (`npm run town`). Bara den påhittade staden är körd.
  - Hur Claude-appens frågor om lov ser ut för en nybörjare. Om Claude på hans dator har verktyget för privata sidor.
  - Hur något låter (det hör bara Pontus och Robin).
  - Sunos koppling till Claude: ingen har kopplat den här. Det som står om den i `docs\suno.md` är läst på Sunos sidor
    2026-12-06, inte provat. Okänt: om den syns i appens Code-flik, och om den kan lämna över en ljudfil.
  - Vilket abonnemang Pontus har hos Suno.
  - Hur ett bygge ser ut. En kontroll ritar numera varje skärm utan webbläsare (`grund\tests\rita.js`, tillagd efter
    provet med Pontus mening) och fångar ett skrivfel i det som ritar. Den ser inte om det blev fint eller går att
    läsa. Därför gäller "prova själv" alltid.
  - I appens visare går det inte att spara en fil, så verktygets "Spara en kopia till fil" fungerar bara i en vanlig
    webbläsare.

## Kvar att göra i grunden och skalen

Från hjälparna som byggde `uppifran`, `sidan` och `bil` i molnet (2026-12-06). Inget av det är gjort.

- **Önskat i grunden:** en ruta i `Pad.setup` där en fri styrspak aldrig får börja (nu avbryter `uppifran` själv
  trycket på pausknappen); ett sätt att gömma styrspaken när den vilar; `Fx`
  ritar bara i skärmens enheter, så ett skal med kamera ritar sina gnistor själv; två knappars tryckytor går in i
  varandra med ungefär 7 enheter.
- **Kan tas bort:** `sidan` och `bil` har var sin rad i `main.js` som går runt ett fel i `grund\src\pad.js`. Felet är
  rättat (en styrspak styrd med tangenter gick på 0,71 när upp eller ner hölls samtidigt). Raderna gör ingen skada.
- **Sett och lämnat:** i `bil` ritas träden över bilen, och i ett fyrkantigt fönster täcker resultatrutan hörnen på
  varv och tid; i `uppifran` kan ett mynt ligga bakom "Tryck för att börja"; i `sidan` klipps kepsen vid banans vänstra
  vägg, och på en mobil som hålls liggande ligger styrspaken och knappen över marken.
- **Kontrollen som ritar** (`grund\tests\rita.js`) når resultatskärmen bara i `tryck` och `sidan`. En liten krok i
  varje skal (`App`) skulle täppa till det.
- **Sidan Skalen:** låt `verktyg\visa-skalen.mjs` ta med ett skal med egna hjälpprogram när det är byggt, så att
  `bil-3d` inte behöver läggas in för hand.
- **I `tryck` kan en sak falla bakom pausknappen** högst upp. Sett i provet med bilspelet.
- **Ljud som saknas i ljudlådan:** bilar, motorer, däck, verktyg och verkstad. Robins spel har inga sådana som filer.
  De får spelas in eller hämtas, med licensen kollad och nedskriven.
- **Föreslaget 2026-12-22 och inte gjort:** en knapp för ljud av och på i de små skalen (`bil-3d` har en); vibration
  i mobilen; ikoner så att ett spel kan ligga på hemskärmen; bildrutor ur ark, för den som vill ha mer än ritade
  former; långa ljud i slinga; fler skal (kort, ord och frågor, bygga och sköta).

## På Robins dator och i hans konto

- Robin har två privata sidor i sitt Claude-konto, gjorda i molnet ur lådan: **Skalen** (alla åtta skalen bakom en
  första sida) och **Tryck och fånga** (det första skalet för sig). Läggs ett skal till eller ändras: lägg ut en ny
  version av Skalen, så att hans länk är densamma. Sidan är Robins egen översikt. Pontus ska inte se den (Robin,
  2026-12-13).
- **Så görs Skalen.** Sju skal kommer ur `node verktyg/visa-skalen.mjs <mapp>`. `bil-3d` läggs till för hand: gör ett
  bygge av det, kör `npm run build`, kopiera byggets `dist\` till `<mapp>\bil-3d\`, och lägg ett kort till på första
  sidan ("Köra bil i 3D"). Glöms det steget försvinner 3D-kortet i nästa version. Sett på sidan 2026-12-06: åtta kort,
  och `bil-3d` ligger med.
- Skalen är gjord före provläget i `verktyg` och före motorljudet i `bil`, så den ligger efter lådan. Provläget märks
  inte på sidan (adressens tillägg fungerar inte i visaren). Motorn skulle höras där.
- Molnchatten som byggde lådan skrev 2026-12-06 att den stängs, på Robins ord till den. Dess sista sparning är
  `25094f6`, och den finns här. Inget därifrån ligger osparat.
- Drok-repot och dess studior har inget med lådan att göra. Inget ur lådan läggs där.
- Robins spelguide (`C:\dev\2D game template`) kopieras ur, aldrig flyttas eller ändras härifrån.
- **Ljudlådan fylls på från Robins dator:** `node ljudlada/fyll-pa.mjs` behöver ffmpeg och spelguidens `library\`.
  Pontus dator behöver ingetdera.
- **Lådan ändrades på Robins bärbara dator 2026-12-22.** Hämta det (`git pull`) på den stora datorn innan något ändras där.
- **Spelguiden på GitHub ligger efter Robins stora dator** (sett från den bärbara 2026-12-22): där finns varken
  `starters\driving-3d`, `a9330f6` eller misstag 83 till 101, som lådan har sitt ur. Från den bärbara skickades
  `library\` upp (`51deb0d`), så de två ska slås ihop på den stora datorn. Det är Robins sak, eller en chatt som äger
  spelguiden: lådans Claude hämtar och ändrar aldrig i spelguiden.
- **Två chattar arbetar med lådan** (2026-12-22): "Projekt för lillebror" på Robins stora dator (`C:\dev\Byggarladan`) och
  en på hans bärbara. Den som ändrar något säger det till den andra, och den andra hämtar (`git pull`) innan den
  ändrar något själv. På den stora datorn sparar Claude med filnamn och skickar upp bara när Robin säger det, varje
  gång (den chattens egen vana).

## Öppet, för Robin

- Texten i `CLAUDE.md`: Robin har sett ett första utkast som bild men inte sagt något om orden. Efter provet med Pontus
  mening är nio ställen förtydligade (2026-12-06, "mitt val"); inget av det Robin har bestämt är ändrat.
- Listan över skal: stryk och lägg till.
- Namnet Byggarlådan.
- Vems GitHub repot ska ligga på när Pontus bygger, och om hans sparade ändringar ska skickas dit. Se `README.md`.
- **Frågorna efter första utkastet** (`docs\fragor.md`, sex för ett spel): du sa 2026-12-22 att Claude i regel ska
  bestämma åt honom. Frågorna står kvar som de är. Ska de bli färre? Claude på den stora datorn och Claude på den
  bärbara läser dina ord lika: fem av de sex kan bestämmas åt honom (arbetsnamnet står kvar, det är bara till honom
  tills han ber om att lägga ut det, känslan börjar på "lagom", det byggs för mobil och dator lika, musik kommer när
  han tar upp det), och "Känns det här som din idé?" blir en vanlig rad när utkastet visas. Stycket "När:" i
  `docs\fragor.md` är då bakvänt (frågorna först, ändringen sedan): bygg inte vidare på det förrän du har svarat.
  Raden i steg 5 i `CLAUDE.md` väntar på samma svar.
- **Ljuden och exempellåten:** ingen har hört dem i lådan. Det är du som får lyssna. Det nya från 2026-12-22 hör du
  så här: starta provsidan och öppna `/ljudlada/` (alla 84 ljuden), och gör ett bygge ur `bil` för motorn. Tre
  saker att tycka om: låter motorn som en bil i det lilla spelet (receptet är MrDrivers, bilen och farten är andra);
  är ljuden i ljudlådan rätt valda (de är valda på beskrivningarna); och ska något skal ha färdiga ljud från början
  i stället för kodade.
- **Siffror som ingen människa har känt på,** bara robotar som spelar: i `uppifran` hjältens fart mot de rödas (150
  mot 50 till 80) och hur långa de sena nivåerna är; i `sidan` hela hoppet; i `bil` greppet (`car.road.grip` 9: den
  som tycker om bilar vill kanske ha mer sladd), gräset och hur långt fram kameran ser. Allt står i varje skals
  `src\rules.js`. Du och Pontus är de som känner efter.
- **Val i `bil` att tycka om:** "Kör igen" är samma bana och "Ny bana" nästa; bästa tiden sparas för varje bana; inget
  bredvid vägen går att köra på.
- **Varianterna av en bred idé:** hör trean hemma bland bilspelen? Den är bucklade bilar att trycka på i verkstan:
  bilar, men ingen körning. De två som körs är banan uppifrån och staden i 3D. Och är det rätt att han får det
  första utkastet direkt och de andra efter hand, i stället för alla på en gång?
- **Sunos koppling till Claude:** om du vill koppla den åt Pontus. Stegen står i `README.md`. Ingen har provat den.
- **Hur ett verktyg för jobbet kommer till hans mobil och stannar där.** Det han skriver ska finnas kvar, också på
  jobbet. Hemma-wifi räcker inte, och en privat sida i Claude-appen kan vara utan minne (inte provat). Det som håller
  är en egen adress på nätet med det tomma verktyget. Den får du sätta upp en gång, om han vill ha ett sådant verktyg.
- **Får Claude skriva in siffror som Pontus läser upp?** Nu är svaret nej, också för en bild på en handbokssida: han
  skriver av dem själv. Det är säkrast, men segt på en mobil. Säg till om du vill ha det annorlunda.
- **En koppling till en egen Tesla,** om han har en och vill. Teslas väg kräver utvecklarkonto, en egen adress och
  betalkort. Inget är inlagt. Se `docs\bilar.md`.
