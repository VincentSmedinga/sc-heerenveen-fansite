# Een wedstrijd invullen of verbeteren

Voor de eigenaar en de redacteuren.
Soms heeft Wikipedia de uitslag nog niet, of staat er een fout in.
Een dag na een wedstrijd zeggen onze pagina's dan nog "Gegevens nog niet beschikbaar".
Op `/beheer/wedstrijden` vul je de wedstrijd zelf in, en iedereen ziet het binnen vijf minuten.
Bij een wedstrijd uit een eerder seizoen duurt dat hoogstens een uur, want de site bewaart die gegevens langer.

## Invullen

1. Open `/beheer/wedstrijden`.
   Bovenaan de zijbalk staat de kaart **Aan de beurt**, alleen in het lopende seizoen.
   Ze toont de wedstrijd die nu aan de beurt is, wat er nog moet en één link voor de eerste stap.
   Tijdens een wedstrijd is dat "Bijhouden", op de wedstrijddag voor de aftrap "Opstelling klaarzetten", en na de wedstrijd de link voor het eerste wat ontbreekt, zoals "Gegevens invullen".
   Is alles bij, dan noemt de kaart de volgende wedstrijd, zonder link.
   Dezelfde stap staat als eerste regel in Te doen op de startpagina van het beheer.
   Daaronder staan in de zijbalk de kaarten "Nieuwe wedstrijd" en "Kwaliteit".
   De wedstrijden van het seizoen staan in drie groepen, elk in een eigen kaart.
   Op een breed scherm staan die kaarten naast de zijbalk, en op een telefoon eronder.
   **Te doen** heeft elke wedstrijd waar nog iets aan ontbreekt, de laatste eerst, en staat er alleen als er iets ontbreekt.
   **Gespeeld** heeft de wedstrijden die begonnen of voorbij zijn, de laatste eerst, en **Nog te spelen** de rest, de eerste eerst.
   Een wedstrijd in Te doen staat ook in zijn eigen groep.
   Wat ontbreekt, zegt een label in de kolom Uitslag: "Uitslag ontbreekt", "Ruststand ontbreekt", "Toeschouwers ontbreken", "Wikipedia wacht", "Wikipedia wijkt af" of "Verschil wacht".
   In het lopende seizoen mist een wedstrijd ook de wedstrijdgegevens, een ruststand of het aantal toeschouwers.
   Bij de KNVB Beker en de Johan Cruijff Schaal tellen de toeschouwers niet.
   Zijn de wedstrijdgegevens in het lopende seizoen er niet of niet af, dan staat in de kolom Gegevens het label "Geen" of "Niet af".
   In een ouder seizoen telt alleen een uitslag die ontbreekt, wedstrijdgegevens die niet meer kloppen en Wikipedia.
   Wat er verder ontbreekt in een ouder seizoen, staat op Kwaliteit van wedstrijden.
   Een ouder seizoen kies je naast de titel.
2. Kies de wedstrijd.
   De naam in de eerste kolom is de enige koppeling in een regel, en onder de naam staan de dag, de tijd en de competitie.
   Tijdens de wedstrijd opent de koppeling het scherm Bijhouden, bij een wedstrijd die wedstrijdgegevens kan hebben de wedstrijdgegevens, en anders de pagina van de wedstrijd.
3. Vul in wat je weet.
   Je hoeft niet alles in te vullen:
   - de **aftrap**: de datum en de tijd, of de datum en een tekst als de tijd nog niet bekend is (zoals "12-14 februari 2027");
   - de **status**: gepland, gespeeld, uitgesteld of geannuleerd (een wedstrijd die niet meer wordt gespeeld); een wedstrijd van de oude Fansite waarvan niemand de uitslag kent, heeft "Uitslag onbekend": vul de uitslag in en kies Gespeeld;
   - de **uitslag**, bij een gespeelde wedstrijd.
     De clubs staan in de volgorde van de wedstrijd: bij een uitwedstrijd staat de tegenstander voorop.
     Bij de beker en de play-offs staat er een kaart met de verlenging, de stand na 90 minuten en de strafschoppen;
   - de **details**: de toeschouwers (alleen bij een gespeelde wedstrijd), de scheidsrechter, het stadion en een opmerking.
     Laat een veld leeg als je het niet weet;
   - de **doelpunten**, in een tabel met twee regels per doelpunt: de minuut, de blessuretijd en de soort (gewoon, strafschop of eigen doelpunt), en daaronder het team dat het doelpunt krijgt en de speler.
     Vul je de uitslag in, dan krijg je zoveel doelpunten als de uitslag vraagt.
     Een doelpunt dat je niet invult, telt niet mee.
     Weet niemand de minuut van een doelpunt, dan laat je hem leeg.
     Met "Doelpunt toevoegen" komt er een rij bij, en de prullenbak bij een doelpunt haalt het weg.
     Wie het doelpunt maakte, volgt uit het team en de soort.
     Maakte een speler van sc Heerenveen het doelpunt, dan kies je hem uit de selectie.
     Maakte een speler van de tegenstander het doelpunt, dan schrijf je zijn naam zoals Wikipedia hem schrijft, en het veld biedt de namen van de club aan.
     Dat geldt ook bij een eigen doelpunt: dat maakte een speler van het andere team.
     Zonder JavaScript past het formulier zich pas aan als je een knop kiest.
4. Schrijf bij "Reden" waarom je dit invult, als dat iets toevoegt.
   Het veld mag leeg.
   Wat je schrijft, komt in het logboek.
   Het veld staat in het blok "Opslaan" onder het formulier.
5. Kies "Opslaan", in hetzelfde blok.

Wil je maar één deel invullen, kies het dan bovenaan in "Delen van de wedstrijd": Uitslag (met de aftrap), Details of Doelpunten.
Je ziet dan alleen dat deel, met de reden en "Opslaan", en je slaat alleen dat deel op.
Wat iemand intussen in een ander deel opsloeg, blijft staan.
Zonder speler binnengekomen doelpunten staan in een zin boven de tabel, met de naam waarmee ze binnenkwamen.
"Alles" toont het hele formulier, en "Wijzigingen" staat er als er wijzigingen van Wikipedia of verschillen wachten.

De doelpunten moeten samen de uitslag geven.
Een uitslag zonder doelpunten mag: voeg ze toe als je ze weet.
De stand komt van Wikipedia en verandert niet mee, dus hij loopt achter tot Wikipedia de uitslag heeft.

## Een wedstrijd toevoegen

Soms bestaat een wedstrijd nergens als bron die de import kan lezen, zoals een bekerwedstrijd uit 2009.
Dan voeg je hem zelf toe.

1. Open `/beheer/wedstrijden` en kies "Wedstrijd toevoegen".
2. Vul het seizoen (zoals 2008/09), de competitie, de ronde, de tegenstander, thuis of uit, de datum, de status en de uitslag in.
   Is de tijd niet bekend, laat hem dan leeg.
   Staat de club er niet bij, kies dan "Een andere club" en schrijf de naam.
3. Vul de **bron** in, zoals "Leeuwarder Courant, 12 mei 2009".
   Je mag feiten overnemen uit een krantenarchief, zoals Delpher: de datum, de uitslag, de doelpuntenmakers en de opstelling.
   Neem nooit de tekst van een krant over.
4. Bewaar de wedstrijd.
   Staat dezelfde wedstrijd er al, ook uit een andere bron, dan weigert het formulier hem en zegt het welke.

De wedstrijd staat daarna op de pagina van de wedstrijd, en je vult er de doelpunten, de details en de wedstrijdgegevens in zoals bij elke andere wedstrijd.
Geen import wijzigt of verwijdert hem, behalve die van het jubileumboek (zie _Een wedstrijd uit het jubileumboek_).
De bron staat in het beheer, op de pagina van de wedstrijd.
De site noemt hem niet (#2566).
Het logboek heeft een regel `match.add` met de bron als reden.

Een wedstrijd die je toevoegde, kun je verwijderen met "Wedstrijd verwijderen" op de pagina van de wedstrijd.
Je mag een reden schrijven.
Dat haalt de doelpunten, de wedstrijdgegevens, de citaten van het forum en de link naar de draad mee weg en kan niet terug.
De citaten en de link staan wel in het logboek.
Een wedstrijd uit een import kun je niet verwijderen.

## Wat de bezoeker ziet

De waarden die je invult, op de plekken waar de waarden van Wikipedia staan.
"Gegevens nog niet beschikbaar" verdwijnt bij een wedstrijd met uitslag.
Op de pagina van een wedstrijd of een seizoen waar de redactie iets invulde, of zelf een wedstrijd toevoegde, staat in de uitklap Bronnen: "Enkele gegevens heeft onze redactie zelf ingevuld of aangepast."
Pagina's over alle seizoenen of over een club tonen de zin ook.

## Een wedstrijd uit het jubileumboek

Staat een wedstrijd in het jubileumboek, dan gaat het boek voor de redactie, ook bij een wedstrijd die je zelf toevoegde.
Boven het formulier staat dan de melding "Uit het jubileumboek.", op de pagina van de wedstrijd, bij de wedstrijdgegevens en bij "Gegevens plakken".
De volgende import van het boek zet de datum, de uitslag, de scheidsrechter, de toeschouwers, de doelpunten en onze opstelling, wissels en kaarten terug.
Is een waarde in het boek leeg, zoals de scheidsrechter, de toeschouwers of een minuut, dan blijft de onze staan.
De doelpunten, de wissels en onze kaarten worden die van het boek: wat je daaraan toevoegde en het boek niet noemt, verdwijnt.
Verbeter een fout uit het boek daarom in het bestand van het seizoen.
Wat er verder blijft en wat niet, staat in de [README van de importer](../apps/importer/README.md) onder _De stap jubileumboek_.

## Wat de import doet

De import leest Wikipedia elk uur, en kijkt voor elk onderdeel dat jij invulde (de aftrap, de uitslag, de doelpunten en de details, elk apart):

- **Wikipedia heeft nog niets:** jouw invoer blijft staan.
  Je hoeft niets te doen.
- **Wikipedia heeft hetzelfde:** de wedstrijd is niet meer van de redactie, en het onderdeel volgt Wikipedia.
  Het label "Aangepast" op de pagina van de wedstrijd verdwijnt als alle onderdelen zo zijn overgenomen.
  Het logboek zegt dat Wikipedia is bijgekomen.
- **Wikipedia schrijft alleen een naam korter of voller:** jouw invoer blijft staan en je hoort er niets over.
  Dit geldt voor doelpuntenmakers en de scheidsrechter: "Berg" of "K. van der Berg" is "Kees van der Berg".
  Hoofdletters en accenten tellen daarbij niet.
- **Wikipedia zegt iets anders:** jouw invoer blijft staan.
  De import schrijft het verschil één keer op, met beide waarden, in het logboek en in de waarschuwing van de import (`pnpm run import:status`).
  De eigenaar en de redacteuren krijgen een mail, en op `/beheer/wedstrijden` staat bij de wedstrijd het label "Wikipedia wijkt af".
  De kaart "Te doen" op de startpagina van het beheer zegt hoeveel afwijkingen op een besluit wachten, en de koppeling erbij opent de groep Te doen van het seizoen waar ze staan.

De uitslag en de doelpunten tellen apart.
Wikipedia zet meestal eerst de uitslag, en pas later de doelpuntenmakers.

## Een afwijking beslissen

Open de wedstrijd met het label "Wikipedia wijkt af".
Per onderdeel dat afwijkt, toont een tabel wat er verschilt, met onze invoer en wat Wikipedia zegt naast elkaar.
Bij de doelpunten en de details staan de volledige regels eronder.
Is een verschil niet in delen te splitsen, zoals een verschil dat al wachtte, dan staat er één rij met de twee volledige waarden en niets eronder.
Schrijf bij "Reden" waarom je beslist, als dat iets toevoegt, en kies:

- **Neem Wikipedia over:** het onderdeel wordt wat Wikipedia zegt en volgt Wikipedia weer.
  Het label "Aangepast" op de pagina van de wedstrijd verdwijnt als er geen onderdeel van jullie meer over is.
- **Houd onze invoer:** jullie invoer blijft staan.
  De import meldt dit verschil niet nog eens, tenzij Wikipedia iets anders gaat zeggen.

Het besluit komt in het logboek, met wie en waarom.
Beslist niemand, dan neemt de import het onderdeel over na zeven dagen, als Wikipedia dan nog hetzelfde zegt.
De eigenaar en de redacteuren krijgen daarover een mail.

De doelpunten van een wedstrijd met wedstrijdgegevens zijn een uitzondering: ze zijn van de wedstrijdgegevens.
"Neem Wikipedia over" verandert daar niets, en de import neemt ze ook na zeven dagen niet over.
Heeft Wikipedia gelijk, pas dan de wedstrijdgegevens aan; anders kies je "Houd onze invoer".
Dat geldt alleen in het lopende seizoen: in een seizoen dat voorbij is blijft jullie invoer staan tot iemand beslist.
Zet Wikipedia zelf de waarde van de redactie terug, dan vervalt de afwijking.

Wie op de server werkt, kan hetzelfde met `pnpm run import:changes`: `accept` neemt Wikipedia over, `reject` houdt de invoer.

## De doelpunten uit het archief van de Fansite

Tellen de doelpunten uit het archief van de Fansite niet op tot de uitslag, dan zet de import ze niet bij de wedstrijd.
De lijst wacht op de pagina van de wedstrijd, op de kaart "Doelpunten uit het archief van de Fansite tellen niet op", en op `/beheer/wedstrijden` staat het label "Verschil wacht".
Kies:

- **Neem de lijst over:** de doelpunten uit het archief komen bij de wedstrijd.
  Vul ze daarna aan.
- **Neem de lijst niet over:** de wedstrijd blijft zoals hij is.

Over deze lijst gaat geen mail, en alleen een redacteur beslist.

## Een verschil tussen twee bronnen beslissen

Soms zeggen twee bronnen iets anders over dezelfde wedstrijd, zoals de sc Heerenveen Fansite en Wikipedia over de uitslag.
De wedstrijd houdt dan de waarde van de bron waar hij van komt, en het verschil wacht op een besluit.
Je vindt zo'n wedstrijd op `/beheer/wedstrijden/kwaliteit`, onder "wijzigingen wachten" bij het seizoen.

Op de pagina van de wedstrijd staat een kaart met dezelfde tabel, met de namen van de bronnen boven de kolommen.
Schrijf bij "Reden" waarom je beslist, als dat iets toevoegt, en kies welke bron je overneemt of houdt.
De import neemt hier niets vanzelf over, en er gaat geen mail uit.
Een verschil dat je afwijst, komt niet terug zolang beide bronnen hetzelfde blijven zeggen.

## Spelerscijfers die verschillen

De selectietabel van Wikipedia heeft per speler het aantal doelpunten in een competitie.
Is dat een ander aantal dan in de wedstrijden of de wedstrijdgegevens, dan staat op `/beheer/wedstrijden/kwaliteit` bij het seizoen "spelerscijfers verschillen".
De pagina erachter noemt de speler, de competitie en de twee aantallen.
Schrijf een reden als dat iets toevoegt, en kies:

- **Neem de wedstrijden over** of **Neem de wedstrijdgegevens over:** het andere aantal komt in de selectietabel.
  De import laat het staan zolang de tabel van Wikipedia hetzelfde zegt als nu.
- **Houd de selectietabel:** de tabel blijft zoals hij is.

Kloppen een wedstrijd of de wedstrijdgegevens niet, verbeter dan die: het verschil verdwijnt daarna vanzelf.

## Spelersgegevens die verschillen

Wat je in het beheer van een speler invult of aanpast, blijft staan: de naam, het rugnummer, de positie en de Wikipedia-pagina.
Een naam hoort bij de persoon: wijzig je hem, dan tonen elk seizoen en elke opstelling de nieuwe naam.
De import schrijft die velden daarna niet meer.
Leest hij op Wikipedia iets anders, dan staat op `/beheer/wedstrijden/kwaliteit` bij het seizoen "spelersgegevens verschillen".
De pagina erachter noemt de speler, het veld, jouw waarde en die van de import.
Schrijf een reden, en kies:

- **Neem de import over:** de speler krijgt de waarde van de import, en de import houdt dat veld weer bij.
- **Houd de redactie:** de speler blijft zoals je hem invulde.
  Dit verschil komt niet terug zolang beide waarden gelijk blijven.

Pas je de speler zelf aan tot hij gelijk is aan Wikipedia, dan verdwijnt het verschil bij de volgende import vanzelf.

## Een vastgehouden wijziging beslissen

De import houdt soms een wijziging van Wikipedia vast, omdat hij verdacht lijkt.
Een voorbeeld is een uitslag die verandert nadat hij een dag stond, een doelpunt in een wedstrijd van een week geleden, of een wedstrijd die van de pagina verdwijnt.
Tot iemand beslist, blijven de wedstrijd en de doelpunten zoals ze zijn.
Een vastgehouden wijziging staat op de kaart "Te doen" van de startpagina.
Op `/beheer/wedstrijden` staat de wedstrijd in de groep Te doen, met het label "Wikipedia wacht".
Dat werkt ook voor een seizoen dat voorbij is.

Open de wedstrijd.
De kaart "Wikipedia wacht" zegt wat er nu op de site staat en wat Wikipedia nu zegt.
Ze zegt ook waarom de wijziging wacht, sinds wanneer Wikipedia het zegt, en wat er zonder besluit gebeurt.
Een koppeling naar de pagina van het seizoen op Wikipedia laat je het zelf nakijken.
Schrijf bij "Reden" waarom je beslist, en kies:

- **Neem Wikipedia over:** de wedstrijd en de doelpunten worden wat Wikipedia nu zegt.
  Staat de wedstrijd niet meer op de pagina, dan gaat hij van de site.
  Hangen er inbreng van fans, een citaat of wedstrijdgegevens aan, dan noemt het scherm eerst wat verloren gaat.
  Pas met "Haal de wedstrijd weg" gaat de wedstrijd weg.
- **Wijs af:** de wedstrijd blijft zoals hij is.
  De import meldt de wijziging niet nog eens, zolang Wikipedia dezelfde waarde toont.

Het besluit komt in het logboek, met wie en waarom.
In het lopende seizoen neemt de import de wijziging over na zeven dagen, als Wikipedia dan nog hetzelfde zegt.
In een seizoen dat voorbij is neemt de import een wijziging nooit zelf over.
Daar blijft de huidige waarde staan tot iemand beslist.
Dat geldt ook voor het seizoen dat net voorbij is, dat de import in juli en augustus nog één keer per week leest.
Alleen de eigenaar of een redacteur ziet deze schermen en kan beslissen.

Een wedstrijd met inbreng van fans haalt de import nooit zelf weg, ook niet na zeven dagen.
Inbreng van fans is een voorspelling, een keuze in Fjouwer, een cijfer, een geteld antwoord uit het archief van de Fansite of een stukje.
De eigenaar en de redacteuren krijgen er één mail over, als zij de mail over afwijkingen van Wikipedia aan hebben.
Een wedstrijd met een citaat, een link naar de draad, wedstrijdgegevens of eigen invoer haalt de import ook niet zelf weg.

Noemt Wikipedia alleen de ronde anders, dan past de import de ronde aan.
Dat doet hij als precies één nieuwe en precies één verdwenen wedstrijd op dezelfde dag tegen dezelfde club in dezelfde competitie zijn.

Wie op de server werkt, kan hetzelfde met `pnpm run import:changes`: `accept` neemt Wikipedia over, `reject` laat de wedstrijd staan.
Een wedstrijd met inbreng van fans, een citaat of wedstrijdgegevens haalt de opdracht niet weg: dat doe je in het beheer.

## De wedstrijdgegevens invullen

Van een gespeelde wedstrijd kun je ook de wedstrijdgegevens invullen: wie speelde, wie er inviel, de doelpunten met wie de assist gaf, de kaarten, de gemiste strafschoppen en, bij een beslissing op strafschoppen, de schoten van de serie.
Kies de wedstrijd in de lijst: de koppeling opent de wedstrijdgegevens.
Of open de wedstrijd en kies "Wedstrijdgegevens" bij "Delen van de wedstrijd".
De kolom Gegevens zegt in één woord hoe het ervoor staat: "Geen", "Niet af", "Klaar" of "Live".
De wedstrijdgegevens hebben een eigen scherm, `/beheer/wedstrijden/<nummer>/gegevens`.

Het formulier is één pagina.
Onder de titel kies je Formulier of Voorbeeld: het voorbeeld is de pagina van de wedstrijd zoals die wordt.
Met "Voorbeeld in nieuw venster" zet je het voorbeeld naast het formulier, bijvoorbeeld op een tweede scherm.
Dat venster loopt mee terwijl je typt, ook zonder op te slaan.
Sluit je het formulier, dan toont het venster de opgeslagen wedstrijdgegevens.
De balk met Gegevens, Opstellingen, Doelpunten, Wissels, Kaarten en Strafschoppen brengt je naar dat deel en telt de fouten erin.
De uitleg bij een kaart staat onder "Uitleg".

1. Schrijf bij Bron de naam van wat je overtypt, zoals "wedstrijdformulier" of "uitzending".
   Schrijf nooit een tekst van een verslag, en neem geen hele tabellen over van een site met statistieken.
2. Kies voor sc Heerenveen de spelers uit de selectie, of kies "Andere speler" en schrijf zijn naam.
   Een speler die de selectie heeft verlaten, staat niet meer in de lijst.
   Speelde hij in een oudere wedstrijd, kies dan "Andere speler" en schrijf zijn naam: het beheer koppelt hem bij het opslaan aan zijn eigen rij.
   Een speler uit de selectie krijgt het rugnummer van de selectie: de lijst toont het voor zijn naam, en er staat geen veld Nr. bij.
   Alleen bij "Andere speler" en bij een speler zonder nummer staat het veld Nr., voor het rugnummer.
   Laat het leeg als de speler geen rugnummer had.
   Voor de tegenstander schrijf je de naam, en de velden bieden de selectie van de club en de namen uit eerdere wedstrijden aan: begin te typen en kies een naam, of schrijf zelf een naam.
   Een naam uit de selectie krijgt bij het opslaan zijn persoon.
   Een speler staat in de gegevens één keer, in de basis of op de bank (de rol).
   De lijst van een plek op de bank toont de spelers die niet in de basis staan, en kies je een speler van de bank voor de basis, dan wordt zijn plek op de bank leeg.
3. Vul de wissels, de doelpunten, de kaarten en de gemiste strafschoppen in.
   Bij 45+1 schrijf je 45 als minuut en 1 bij Extra, voor de blessuretijd.
   De minuut van een doelpunt, een kaart en een wissel mag leeg blijven als niemand hem weet.
   Die gebeurtenis staat dan onder de andere, zonder minuut.
   Een gemiste strafschop heeft wel een minuut nodig.
   Bij een wissel of een rode kaart zonder minuut kennen we de minuten van die spelers niet.
   Ze tellen niet mee in hun totaal aan minuten.
4. Is de kant van de tegenstander ook af, kies dan bij "Is de kant van de tegenstander ook af?" voor Ja.
   Dan tellen elf spelers, de bank en wie scoorde ook voor hem mee.
5. Kies bij Opstelling en bank van elk team de formatie, zoals 4-3-3, als je hem weet.
   Zonder formatie kunnen de wedstrijdgegevens ook klaar zijn.
6. Is de wedstrijd op strafschoppen beslist, vul dan eerst bij de wedstrijd de uitslag van de serie in (bij Strafschoppen, op de kaart Verlenging en strafschoppen).
   Dan staat op het scherm van de wedstrijdgegevens voor elk team de lijst Strafschoppenserie.
   Zet in de volgorde van de rondes één rij per schot: de speler en de uitkomst (Raak, Naast of Gestopt).
   Bij een tegenstander wiens kant niet af is, mag je de speler leeg laten.
   Het aantal schoten dat raak is, moet de uitslag van de serie geven.
7. Kies "Opslaan".

De lijst bij de formatie heeft de gebruikelijke formaties.
Is jouw formatie er niet bij, kies dan Anders en schrijf hem in het veld eronder, zoals 4-1-2-1-2.
Een formatie is getallen met een koppelteken ertussen, zonder spaties, en de getallen zijn samen tien: de veldspelers, zonder de keeper.
Zonder JavaScript staat het veld altijd op het scherm en telt het alleen bij de keuze Anders.
De formatie komt op de pagina van de wedstrijd bij de naam van het team, en staat er niets als er geen is.

Je kunt de wedstrijdgegevens in meerdere keren invullen.
Zolang de status "Bezig" is (de lijst zegt "Niet af"), mag er nog iets ontbreken.
De gegevens staan dan al op de pagina van de wedstrijd, binnen vijf minuten, met de melding "We vullen de gegevens van deze wedstrijd nog aan", en Wedstrijden en Uitslagen linken ernaar.
Kies "Klaar" als alles erin staat.
Dat lukt alleen als de regels niets vinden: elf spelers in de opstelling, een wissel van iemand die op het veld staat, doelpunten die samen de uitslag geven, en zo verder.
Vinden de regels nog iets, dan bewaart het scherm je gegevens als "Bezig" en zegt bij het veld wat er mis is.

Verandert de uitslag daarna, bijvoorbeeld omdat Wikipedia hem verbetert, dan blijven de gegevens staan en zegt de lijst "Klopt niet" bij de wedstrijd.
Het scherm laat zien wat niet meer klopt.

De doelpunten van een wedstrijd met wedstrijdgegevens pas je alleen daar aan.
Het formulier van de wedstrijd laat ze dan zien, met een link naar de wedstrijdgegevens.

"Wedstrijdgegevens weghalen" (in de rij onder het formulier, met een reden als je die wilt geven) haalt de gegevens weg en zet de doelpunten terug op wat Wikipedia zei.

### Wedstrijdgegevens tijdens de wedstrijd

Vanaf de dag van de wedstrijd kun je de wedstrijdgegevens al invullen, terwijl de wedstrijd nog wordt gespeeld.
De wedstrijd blijft dan gepland, zonder uitslag, en op de pagina van de wedstrijd staat "Live" zodra de aftrap voorbij is, met de stand uit de doelpunten die je invult.
Voor de aftrap staan de aftrap en de opstelling erop.
De doelpunten van zo'n wedstrijd tellen nergens mee, tot hij is afgelopen.

Wil je de gegevens bijhouden vanaf je telefoon, kies dan "Gegevens bijhouden" in de rij onder het formulier van de wedstrijdgegevens, of de naam van de wedstrijd in de lijst, zolang de wedstrijd bezig is.
De opstelling maak je eerst in het volledige formulier.
Op het snelle scherm voeg je een doelpunt, een kaart of een wissel toe: kies bij "Voor wie" sc Heerenveen of de tegenstander, vul de minuut in en kies de speler.
Bij minuut 45, 90, 105 en 120 verschijnt het veld Blessuretijd naast de minuut.
Een tweede gele kaart voor dezelfde speler wordt vanzelf een geel-rode kaart.
Bovenaan staat de balk "Op deze pagina:" met sprongen naar Doelpunt, Kaart, Wissel en Gebeurtenissen.
Elke gebeurtenis is meteen opgeslagen en staat in de lijst eronder, de laatste bovenaan.
Zie je een fout, kies dan "Haal weg" bij de gebeurtenis en daarna "Ja, haal weg".
Slaat een collega tegelijk iets op, dan blijven allebei de gebeurtenissen staan.
Heb je het volledige formulier open terwijl iemand anders iets bewaart, dan weigert het formulier te bewaren en zegt het dat iemand anders de gegevens heeft bewaard.
Wat je typte blijft staan.

Is de wedstrijd afgelopen, kies dan de link "Wedstrijd afgelopen" in de blauwe balk onder het formulier van de wedstrijdgegevens.
Je ziet de stand uit de doelpunten in de bewaarde gegevens, die je kunt aanpassen, en kiest dan nog eens "Wedstrijd afgelopen".
De wedstrijd heeft dan zijn uitslag en "Live" is weg.
De gegevens blijven bezig: maak ze af (de bank, de minuten) en zet ze dan op klaar.
Verlenging en strafschoppen vul je in met het formulier van de wedstrijd.

## Gegevens plakken

Typ je de wedstrijdgegevens liever als tekst uit een bron die je naast je hebt?
Kies dan in de rij onder het formulier van de wedstrijdgegevens "Tekst plakken", of ga naar `/beheer/wedstrijden/<nummer>/gegevens/plakken`.
Je plakt de tekst in een eenvoudig formaat en krijgt het formulier van de wedstrijdgegevens terug, met alles ingevuld.
Plakken bewaart niets: pas "Opslaan" in het formulier doet dat, met dezelfde controle als bij gegevens die je met de hand invulde.

Het scherm laat het formaat zien, met een voorbeeld dat je kunt kopiëren.
De tekst heeft kopjes, elk op een eigen regel, en daaronder een regel per speler of gebeurtenis:

- `Opstelling` en `Bank`: een rugnummer en een naam, zoals `4 Van Aken`.
  Zet `(a)` achter de aanvoerder.
  Voor sc Heerenveen volstaat het rugnummer van de selectie, en een speler uit de selectie krijgt bij het opslaan altijd dat nummer.
  Had een speler geen rugnummer, schrijf dan alleen zijn naam, zoals `Van Aken`.
- `Wissels`: de minuut, wie erin komt en voor wie, zoals `61 12 voor 8` of `90+2 Smit voor Jansen`.
  Weet niemand de minuut, zet dan een vraagteken: `? 12 voor 8`.
- `Doelpunten`: de minuut en de speler die scoorde, met `assist Jansen`, `strafschop` of `eigen doelpunt` erachter.
  Weet niemand de minuut, zet dan een vraagteken: `? Smit`.
  Onder het kopje van een kant staan de doelpunten die die kant kreeg.
  Bij een eigen doelpunt is de naam een speler van de andere kant.
- `Kaarten`: de minuut, `geel`, `geel-rood` of `rood`, en de speler, zoals `34 geel Jansen`.
  Weet niemand de minuut, zet dan een vraagteken: `? rood Jansen`.
- `Strafschoppen`: de minuut, `gemist` of `gestopt`, en de nemer, zoals `55 gemist Jansen`.
- Na het kopje `Tegenstander` staan dezelfde kopjes voor de tegenstander.
- `Formatie: 4-3-3`: de formatie van een team, op een eigen regel bij het team.
  Boven het eerste kopje is het de formatie van sc Heerenveen, en onder `Tegenstander` die van de tegenstander.
  Een formatie die niet klopt, staat onder "Niet gelezen" met de reden.

Hoofdletters en de volgorde van de kopjes doen er niet toe, en een kopje dat ontbreekt is leeg.
Een regel die met `#` begint, is commentaar.
Een naam mag een rugnummer zijn.

Het scherm zoekt een speler van ons eerst op rugnummer in de selectie van het seizoen, dan op de volledige naam, en dan op de achternaam.
Vindt het niet precies één speler, dan staat de regel onder "Kies een speler" en moet je in het formulier kiezen.
Het zet nooit zelf een speler in de selectie.
Een regel die het niet kan lezen, staat onder "Niet gelezen", met het nummer van de regel en de reden, en verandert niets in het formulier.
Staan er al gegevens, dan vraagt het scherm eerst of het formulier vervangen mag.
De tekst komt niet in het logboek en is hoogstens 20.000 tekens.

## Invoer weghalen

Op de pagina van een wedstrijd met een invoer staat naast het formulier, onder "Laatste invoer", een blok "Invoer weghalen".
Klap het open, schrijf een reden als je die wilt geven, en kies de rode knop.
Dat zet wat jij invulde terug naar wat er stond voor de eerste invoer.
Daarna leest de import weer wat Wikipedia zegt, zoals bij elke andere wedstrijd.
Een afwijking die nog wachtte, vervalt.

Heeft de wedstrijd wedstrijdgegevens, dan blijven de doelpunten staan: ze horen bij die gegevens.
Die haal je weg met "Wedstrijdgegevens weghalen".

Een onderdeel dat Wikipedia al had overgenomen, blijft zoals het is.

## Citaten van het forum

Bij een wedstrijd kun je een link naar de draad op het forum zetten en tot drie citaten van forumleden invoeren.
Kies op de pagina van de wedstrijd "Citaten van het forum".
Voer pas citaten in zodra de forumregels zeggen dat berichten op de site mogen worden geciteerd.

- **De draad:** plak het adres van de draad, dat met `https://forum.heerenveen.org/` begint, en kies "Bewaar de link naar de draad".
  Een leeg veld haalt de link weg.
- **Een citaat toevoegen:** plak de tekst van het bericht (hoogstens 280 tekens), de schermnaam van het lid en de link naar het bericht.
  De tekst staat er zoals hij is geschreven.
  Laat je een stuk weg, zet dan […] op die plek.
- **Een citaat weghalen:** kies "Haal weg" bij het citaat.
  Een citaat bewerken kan niet: haal het weg en voeg het opnieuw toe.
- **Hoogstens drie:** zijn er drie citaten, dan staat er geen formulier meer tot je er een weghaalt.

De import verandert de link en de citaten nooit.
Toevoegen, weghalen en de link zetten komen in het logboek, en bij weghalen staan de tekst, de schermnaam en de link van het citaat erbij.
De pagina van een wedstrijd toont de citaten in de kaart "Wat fans ervan vonden", onder de opstelling.
Bij elk citaat staan de schermnaam en een link naar het bericht, en onder de citaten staat de link naar de draad.
Een wedstrijd zonder citaat heeft de kaart niet, ook niet als er wel een link naar de draad is.
Onder de kaart staat een link naar het contactformulier voor een lid dat zijn bericht weg wil.
Haal het citaat dan weg, en zet het ook weg als het lid het vraagt: het staat meteen niet meer op de pagina.

## Het logboek

Elke invoer, elk weghalen en elke keer dat de import iets doet met jouw invoer komt in het logboek (`audit_log`), met wie of "de import", wat en waarom.
Er is nog geen scherm om het te lezen; zie de [README van het databasepakket](../packages/db/README.md).
