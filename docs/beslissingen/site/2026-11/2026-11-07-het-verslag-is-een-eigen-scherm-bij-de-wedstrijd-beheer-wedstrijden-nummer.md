# Het verslag is een eigen scherm bij de wedstrijd: `/beheer/wedstrijden/<nummer>/verslag`

- **Datum:** 7 november 2026
- **Besluit:** het verslag van een gespeelde wedstrijd vul je in op een scherm van zijn eigen, naast het formulier van de wedstrijd (#829).
  Het scherm heeft kopjes voor Gegevens (de bron, de status en of de tegenstander ook af is) en, voor sc Heerenveen en daarna voor de tegenstander, Opstelling en bank, Wissels, Doelpunten, Kaarten en Gemiste strafschoppen.
  De tegenstander is optioneel: "Is de kant van de tegenstander ook af?" zet `opponent_complete`.
  Een wedstrijd die niet bestaat of niet gespeeld is, geeft de pagina "niet gevonden".
  - **De lijst met wedstrijden** heeft een kolom Verslag met Leeg, Bezig, Klaar of Controleer, en een link naar het scherm; het formulier van de wedstrijd linkt er ook naartoe.
    Later: zie _De lijst met wedstrijden in het beheer heeft één link per regel, die volgt uit de staat_ (8 november 2026): de kolom heeft nu andere woorden en geen link meer.
  - **Rijen en knoppen:** elke lijst is een `InputTable` met een knop om een rij toe te voegen en een knop per rij om hem weg te halen, zodat het scherm zonder JavaScript werkt.
    Elk veld en elke knop noemt zijn rij ("Wissel 2, minuut"), en de eerste knop van het formulier is een verborgen "Opslaan", zodat Enter niets weghaalt.
  - **Een gebeurtenis wijst naar een speler met het nummer van zijn rij** in de lijst van zijn team (`3`), en een doelpunt wijst met het team en het nummer (`wij-3`), omdat de scorer van een eigen doelpunt bij het andere team staat.
    Haal je een speler weg, dan wissen de plekken die naar hem wezen en schuiven de nummers erachter op (`applyReportButton`).
    De keuzelijsten met spelers volgen de opstelling zoals ze getypt is: met JavaScript meteen, zonder JavaScript na elke knop en na elke keer opslaan.
  - **Een nieuw verslag** begint met elf lege rijen voor onze opstelling en met de doelpunten van de wedstrijd op naam, zodat de redacteur alleen hoeft te kiezen wie speelde.
    Een rij waar niets in staat, telt niet mee.
  - **Het veld Bron:** erboven staat in één zin wat erin hoort: de naam van wat je overtypt, nooit tekst van een verslag en geen hele tabellen van een site met statistieken.
- **Waarom:** het formulier van de wedstrijd gaat over de uitslag en de aftrap, het verslag is veel groter.
  Twee schermen houden beide klein, en een beheerder kan een wedstrijd opslaan zonder het verslag te raken.
- **Alternatieven:** alles in één formulier (honderd velden op één pagina, en elke kleine correctie bewaart ook het verslag).
- **Later:** zie _De gegevens van een wedstrijd heten wedstrijdgegevens, een link ernaar zegt wedstrijd en het deel van het formulier heet Details_.
  Het scherm blijft een eigen scherm, nu op `/beheer/wedstrijden/<nummer>/gegevens`.
