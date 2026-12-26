# De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past

- **Datum:** 1 november 2026
- **Besluit:** de vier vlakken van een kaart, `default` (wit), `strong`, `warm` en `soft`, en het doorzichtige vlak hebben een vaste betekenis.
  Een kaart krijgt het vlak van de eerste regel die past:
  1. **Wit** (`default`): de kaart is waar de pagina voor bestaat.
     Dat zijn de hoofdinhoud van de pagina, zoals de lijsten met nieuws, het programma en de uitslagen, en het overzicht van ons seizoen.
     De blokken van de homepage zijn allemaal wit, want elk blok is er de inhoud.
  2. **Sterk** (`strong`): de kaart gaat over de mensen of organisaties achter de inhoud, of is aan hen gericht.
     Voorbeelden zijn de hoofdtrainer, "Ben je zelf een bron?" en later het officiële clubnieuws.
  3. **Warm** (`warm`): iets opmerkelijks, zoals een kaart die bijzonder of oorspronkelijk is of een uitnodiging.
     Voorbeelden zijn de grafieken van het seizoen, de ringen van Doelpunten per kwartier en de nieuwsbrief van de LC.
     Ongeveer één kaart op de zes, zonder vast maximum per pagina, en nooit om buren van elkaar te onderscheiden.
  4. **Zacht** (`soft`): ranglijsten, lijsten en records die bij de hoofdinhoud horen, de filters, de kaart van de eerste zoekvraag en al het andere dat de pagina aanvult.
  5. **Transparant** (`transparent`): bronvermeldingen.
     De schakelaar voor de competitie blijft zoals hij is, zonder vlak.
  6. **Buurkaarten mogen dezelfde kleur hebben.**
     Moeten twee kaarten uit elkaar, verander dan de volgorde of de kop, niet de kleur.
  7. **Kleur is nooit het enige teken.**
     In donker zijn zacht en wit gelijk, en warm en sterk ook, dus de betekenis moet ook uit de plaats en de kop komen.
- **Wat verandert:** bijna niets.
  Thuis en uit op Statistieken wordt wit (was warm).
  De filters op `/nieuws` en `/nieuws/podcasts` en de kaart van de eerste zoekvraag blijven zacht: te veel witte kaarten maken de pagina's saai en geven minder aanwijzingen over wat belangrijk is.
  Alle andere kaarten houden hun vlak, ook de homepage en `ArticleCard` (zacht).
- **Waarom:** de kleuren van de kaarten waren vooral gekozen om buurkaarten van elkaar te onderscheiden en zeiden niets.
  Ze wisselden om en om, zes kaarten op vijf pagina's waren warm, en zacht was de vuilnisbak geworden voor ongeveer vijftien kaarten.
  Met een betekenis kan een agent bij een nieuwe kaart kiezen zonder te raden, en weet de bezoeker dat warm iets bijzonders is.
- **Nadeel:** het oordeel "opmerkelijk" blijft van een mens.
  Er komt geen test die de regels afdwingt, en een kaart kan dus ten onrechte warm blijven.
  Naast elkaar kunnen twee witte of twee zachte kaarten staan, zodat de rand en de kop het onderscheid moeten maken.
- **Gevolg:** de regels staan in de Storybook-pagina van `Card`, met het lijstje "Welk vlak kies ik?".
  De vlakken, de tokens en het contrast veranderen niet.
- **Alternatieven:** de kleuren laten wisselen om buren te onderscheiden (zoals het was: geen betekenis, en elke nieuwe kaart vraagt een gok).
  Een vast maximum aan warme kaarten per pagina (een getal dat niets zegt over wat opmerkelijk is).
  Een test die de regels afdwingt (een machine kan niet bepalen wat opmerkelijk is).
  Een tweede soort vlak, of nieuwe kleuren (niet nodig voor de regels; de projecteigenaar probeert later vier kleuren in donker).
- **Later:** zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_ (1 november 2026): Onze uitslagen op de pagina van een club blijft niet warm maar wordt zacht, en Wedstrijden daar wordt wit (regel 1 en regel 4).
- **Later:** zie _Statistieken heeft een kaart Opmerkelijk: één feit per dag, in vaste volgorde_ (1 november 2026): met de kaart Opmerkelijk zijn drie van de tien kaarten op Statistieken warm (regel 3).
- **Later:** zie _Op Spelers is de ranglijst witte inhoud, en de bijzondere doelpunten staan in de zijkolom_ (1 november 2026): op de pagina Spelers is de ranglijst Doelpuntenmakers de hoofdinhoud en dus wit (regel 1 in plaats van regel 4); op Statistieken blijft de top 5 zacht.
- **Later:** zie _Tegenstanders heeft een zijkolom met de kaart Gemiddeld resultaat, en "Alle tegenstanders" is wit_ (4 november 2026) in `site/`: op de pagina Tegenstanders is de lijst met alle tegenstanders de hoofdinhoud en dus wit (regel 1); de top 10 in de zijkolom is zacht (regel 4).
- **Later:** zie _De homepage kiest zijn kaartvlakken op soort inhoud, en dit geldt alleen voor de homepage_ (9 november 2026) in `site/`: op de homepage zijn `ArticleCard` warm en Wedstrijden en Stand zacht, en de blokken zijn niet meer allemaal wit; `ArticleCard` is niet meer zacht.
- **Later:** een kaart van een spel (`game`) volgt deze regels niet meer: ze is altijd wit of doorzichtig (zie _Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel_, 25 november 2026, #1648).
- **Later:** zie _De kaart Eredivisie sinds 1990/91 op Historie toont drie clubs met ons in het midden_ (13 december 2026, #2062) in `site/`: de ranglijst in die kaart blijft wit, zoals de kaarten om haar heen (niet zacht, regel 4).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: regel 7 ("in donker zijn zacht en wit gelijk, en warm en sterk ook") klopt niet meer, want in donker zijn de vier vlakken te onderscheiden aan hun helderheid.
  De regels 1 tot en met 6 blijven.
- **Later:** zie _Het vlak van een kaart volgt de kolom, en warm is alleen voor de site zelf_ en _Een opvallende kaart met cijfers mag sterk zijn, van een vaste lijst en hoogstens één per pagina_ (25 december 2026): voor een nieuwe of gewijzigde kaart vervallen de regels 1 tot en met 4.
  De regel over de transparante kaart, over buurkaarten en dat kleur nooit het enige teken is, blijft.
- **Later:** zie _De kaarten die de regel voor warm en sterk duidelijk breken, krijgen nu hun vlak_ (25 december 2026, #2597): de filters op `/nieuws` en `/nieuws/podcasts` zijn nu warm.
- **Later:** zie _Doelpunten per kwartier toont voor en tegen als staven naast elkaar_ (25 december 2026).
  De kaart heeft nu staven in plaats van ringen; het vlak blijft.
