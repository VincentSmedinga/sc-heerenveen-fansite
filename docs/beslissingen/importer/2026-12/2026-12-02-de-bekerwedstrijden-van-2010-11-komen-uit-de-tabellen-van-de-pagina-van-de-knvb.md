# De bekerwedstrijden van 2010/11 komen uit de tabellen van de pagina van de KNVB Beker

- **Datum:** 2 december 2026
- **Besluit:** de import leest onze 2 bekerwedstrijden van 2010/11 en hun doelpunten uit de tabellen per ronde op de pagina `KNVB Beker 2010/11 (mannen)` (#1865).
  Dat doet `readCupTables`, zoals bij 2007/08.
  `cupTableSeasons` in `apps/importer/src/read-round-tables.ts` zegt per seizoen hoeveel wedstrijden van ons zo'n pagina heeft.
  De rest van het seizoen blijft via de gewone weg lopen: de competitie en de stand komen van hun eigen pagina's, met blokken `Footballbox2`.
  De ronde is de kop van het tweede of derde niveau boven de tabel (`3e ronde` wordt `Derde ronde`).
  Heeft de pagina een ander aantal wedstrijden van ons, of een rij die de lezer niet kent, dan schrijft de import niets en noemt de melding de pagina.
- **Waarom:** de pagina had geen blokken `Footballbox2`, dus `readCup` zag geen wedstrijden en `checkEmptyCupPage` zweeg, omdat er nog geen bekerwedstrijd uit die pagina in de database stond.
  Zo miste het seizoen zijn twee bekerwedstrijden zonder dat iemand het merkte.
- **Alternatieven:** de tabellen voor elk seizoen lezen als de pagina geen blokken heeft (een pagina die we niet kennen zou dan stil geen of te weinig wedstrijden geven; hier staat het verwachte aantal vast); het seizoen in de lijst van `footballBoxPages` zetten (dat leest dan ook de competitie van een pagina in tabellen, die 2010/11 niet heeft); de wedstrijden met de hand invoeren (zonder doelpunten van de import).
- **Niet besloten:** een waarschuwing voor een lege bekerpagina in elk seizoen.
  Dat vraagt het issue niet.
