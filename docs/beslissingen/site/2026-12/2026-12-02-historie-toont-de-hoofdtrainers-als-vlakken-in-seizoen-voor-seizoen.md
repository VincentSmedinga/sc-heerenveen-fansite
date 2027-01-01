# Historie toont de hoofdtrainers als vlakken in Seizoen voor seizoen

- **Datum:** 2 december 2026
- **Besluit:** in de kaart Seizoen voor seizoen op Historie snijden de periodes van de hoofdtrainers de grafiek in vlakken met hun achternaam erin, en een ingeklapt lijstje eronder geeft ze in woorden (#1825).
  - **De vlakken** (`coachSlicesOf`, `coachSlices.ts`): een plek is een seizoen van 1 juli tot en met 30 juni, en een moment daarin ligt dat deel van de plek verder, dus 1 oktober 1992 ligt op 2,25.
    Elke hoofdtrainer met een periode heeft een vlak, ook een zonder wedstrijd in onze gegevens, want de periodes komen uit de tabel met de staf.
    Een interim-periode is `apart`: een zandkleurig vlak met een cursieve naam.
  - **De grens** tussen twee hoofdtrainers ligt waar de eerdere eindigde, en anders waar de volgende begon.
    Een einde op de dag telt tot het eind van die dag (30 juni 2004 geeft een grens op 1 juli).
    Een einde op de maand of het jaar telt vanaf het begin ervan, want de hoofdtrainer vertrok erin en hoe eerder we de grens leggen, hoe minder hij in de volgende periode reikt.
    Een grens ligt nooit vóór de vorige, en het laatste vlak loopt tot nu.
    Zo sluit het gat van 3 tot 5 februari 2010, en overlapt Lodeweges (die "in 2014" begon) Van Basten (tot juli 2014) niet.
    Het vlak van Henk Brugge, die 47 dagen in de tabel staat, is zo ongeveer 25 dagen: van het einde van Van Persie op 23 februari tot het einde van 20 maart 2025.
  - **De namen:** de achternaam met een hoofdletter (`De Haan`), in rijen boven de lijn.
    De volgorde is eerst de vaste hoofdtrainers in de volgorde waarin ze begonnen, dan de interim-periodes van lang naar kort, elk in de eerste vrije rij.
    Past een naam in geen enkele rij, dan blijft hij weg, en een naam die over de rechterrand zou gaan, eindigt aan de rand.
    Twee namen in een rij houden 4 pixels tussen zich vrij.
    Daarin zit ook de marge voor het kerning, dat een naam alleen smaller maakt.
  - **De breedte van een naam** volgt uit de breedte van elke letter van Atkinson Hyperlegible Next, in duizendsten van een em.
    `pnpm --filter site measure-name-widths` meet ze één keer in het Chromium van Playwright en schrijft `src/name-widths.json`.
    De rijen komen zo zonder nieuwe dependency, zonder verzoek aan een derde en zonder meting in de browser, die flikkert en zonder JavaScript niet werkt.
    Een letter die niet in de tabel staat, telt als de breedste letter.
    De cursieve letters zijn even breed als de rechte, de tekens verschillen.
  - **De rijen per stap** (`nameRowsOf`, `nameRows.ts`) gelden voor de kleinste plot van elke breedtestap van `BarChart`: 254 pixels op een telefoon van 320, 484 pixels bij 32rem en 868 pixels bij 56rem (`name-plots.ts`).
    `e2e/coach-slices.spec.ts` meet die breedtes in de browser, en dat de namen elkaar daar niet raken, zodat een wijziging van de opmaak die ze verschuift daar faalt.
  - **Wat de berekening geeft:** met de 18 echte periodes staan op de brede grafiek alle 18 namen, op een tablet 17 (Brugge blijft weg) en op 320 pixels 13.
    Het ontwerp liet er op 320 pixels twaalf staan en zes weg, met een schatting van de letterbreedte.
    Met de echte maten blijven er vijf weg: De Haan in 2015, Tobiassen, Van Wonderen, Van Persie en Brugge.
    Alle vijf staan in het lijstje.
  - **Het lijstje** is "De 18 hoofdtrainers met hun periode" (het getal komt uit de gegevens): een `Disclosure` dat dicht staat als de pagina laadt, direct onder de zin die zegt wat de vlakken zijn.
    Het heeft een `PlayerList` met de voornaam licht en de achternaam sterk, de nieuwste eerst, met de periode zoals Resultaten per hoofdtrainer die schrijft en "interim ·" ervoor bij een interim-periode.
    Op een brede kaart staat het in drie kolommen met alle namen, op een telefoon staan er vijf met "Toon alle 18 hoofdtrainers" (zie _`ShowAll` kan alleen op een smal blok verbergen, en `PlayerList` kan drie kolommen hebben_).
    De grafiek is verborgen voor een schermlezer en het lijstje is de tekst.
  - **Zonder hoofdtrainer met een periode,** of als de staf niet te lezen is, is de grafiek zoals ze was: geen vlakken, geen namen, geen lijstje.
    De pagina logt de fout, zoals bij Resultaten per hoofdtrainer, en leest de staf met dezelfde gegevens (`getCoachResultData`).
  - **De hoogte van de grafiek** blijft 7,5rem.
    De seizoenen in de Eerste divisie (1991/92 en 1992/93), waar de lijn onder de grond gaat, hebben hun vlak boven de grond: het vlak loopt door de naamzone en de plot, de lijn zakt eronder.
- **Waarom:** een aparte band hing los van de grafiek en had op een telefoon geen plek voor de namen.
  De periodes van de hoofdtrainers zijn gewone gegevens van de staf, dus een vlak voor een coach zonder wedstrijd is waar.
  Dicht kost minder hoogte, en Resultaten per hoofdtrainer geeft de namen en periodes al in een tabel.
- **Alternatieven:** een band onder de grafiek; een band met één regel; alleen een zin; de browser de namen laten meten; een schatting van de letterbreedte (het ontwerp deed dat en kreeg er een naam te weinig mee); elke periode op zijn eigen begin en einde zetten, met overlap en gaten; het lijstje open; hoofdtrainers zonder wedstrijd weglaten.
- **Buiten dit besluit:** een tooltip met de hoofdtrainer van een seizoen bij de lijn.
  De vlakken en het lijstje zeggen het al.
- **Later:** zie _De namen van de hoofdtrainers passen ook met grote tekst, en de huidige hoofdtrainer krijgt als eerste een rij_ (10 december 2026): de rijen gelden voor zeven breedtestappen en tellen de letterafstand van WCAG 1.4.12 mee, de huidige hoofdtrainer gaat vóór in de volgorde, en de aantallen namen en de drie breedtes hierboven kloppen niet meer.
- **Later:** zie _Records is een eigen pagina onder Wedstrijden_ en de beslissingen erbij (26 december 2026): de kaart heet Onze plek per seizoen (#2702).
- **Later:** zie _Een openbare pagina zegt met één regel dat een deel niet lukt_ (23 december 2026, #2449): de pagina zegt het nu ook.
