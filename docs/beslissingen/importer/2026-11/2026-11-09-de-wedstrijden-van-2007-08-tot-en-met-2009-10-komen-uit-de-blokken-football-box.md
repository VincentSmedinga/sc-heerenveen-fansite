# De wedstrijden van 2007/08 tot en met 2009/10 komen uit de blokken `football box`

- **Datum:** 9 november 2026
- **Besluit:** één lezer van `football box` en `footballbox2` (`readFootballBoxes`) leest de zes pagina's uit het onderzoek in `docs/onderzoek-wedstrijden-2007-2010.md`, voor 63 wedstrijden (#1001).
  De wedstrijden die alleen in een kruistabel staan, importeren we niet, want een wedstrijd heeft bij ons een datum nodig.
  - **De pagina's:** de vaste lijst zegt per pagina de taal, het aantal wedstrijden van ons en onder welke kop welke competitie staat.
    Een ander aantal, een kop of een ronde die we niet kennen, of een wedstrijd zonder uitslag is een fout, en de import schrijft dan niets.
  - **De rondes:** de ronde krijgt een Nederlandse naam, zoals `Speelronde 12`, `3e ronde`, `Groepsfase, wedstrijd 2/6` en `Halve finale, wedstrijd 1/2`.
  - **De clubs:** een lijst in de lezer (`englishClubs`) vertaalt de Engelse titel van een tegenstander naar de naam en het artikel van de Nederlandse Wikipedia.
    Een club die er niet in staat, is een fout.
  - **De doelpuntenmakers:** een doelpunt van een Engelse pagina houdt de naam en verliest de link, want een Engelse titel is geen artikel dat we kennen.
    `playerLinker` koppelt het doelpunt op de naam aan een speler van het seizoen, en het wordt geen persoon.
    Tellen de doelpunten niet op tot de uitslag, dan krijgt de wedstrijd geen doelpuntenlijst en een regel in het logboek.
  - **De tijd:** een tijd telt alleen als de pagina de tijdzone noemt.
    Een tijd in een andere zone, zoals `22:05 EEST (UTC+3)`, rekent de lezer om naar onze tijd; zonder zone houdt de wedstrijd alleen de dag.
  - **Geen stand:** deze pagina's hebben geen ranglijst en geen uitslagen van de andere clubs, dus `standings` en `league_results` blijven leeg voor deze seizoenen.
- **Waarom:** het zijn de enige pagina's met de datum, de uitslag en de doelpuntenmakers, en de lezer past op alle zes.
- **Alternatieven:** een kruistabel met alleen een uitslag (geen datum, dus geen wedstrijd); alle wedstrijden met de hand invoeren (63 wedstrijden invoeren kost de redactie veel tijd).
- **Later:** sinds 9 november 2026 leest dezelfde lezer ook een zevende pagina, met de 34 competitiewedstrijden van 2008/09 in een tabel; zie _De competitie van 2008/09 komt uit de tabel op de seizoenspagina van de club_.
  Samen zijn het 97 wedstrijden.
- **Later:** sinds 26 november 2026 heeft 2007/08 ook de competitie en de beker, uit twee pagina's met tabellen per ronde, en `league_results` krijgt de uitslagen van dat seizoen; zie _De competitie van 2007/08 komt uit het programma op de pagina van de Eredivisie_ (#1676).
  Samen zijn het 133 wedstrijden, en de pagina's van 2007/08 met tabellen hebben de soort `programme` en `cup`.
- **Later:** zie _De nacompetitie van 1993 komt van haar eigen pagina op Wikipedia_ (30 november 2026): de lijst heeft ook 1992/93, met vier wedstrijden en zonder competitie, en de controle op 34 competitiewedstrijden geldt daar niet.
- **Later:** sinds 27 december 2026 komen de uitslagen van de andere clubs van 2008/09 en 2009/10 uit het programma op de pagina van de Eredivisie (_De uitslagen van 2008/09 en 2009/10 komen uit het programma, alleen de uitslagen_).
