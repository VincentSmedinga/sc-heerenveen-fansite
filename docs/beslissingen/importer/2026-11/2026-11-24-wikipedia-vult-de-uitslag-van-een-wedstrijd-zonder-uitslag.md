# Wikipedia vult de uitslag van een wedstrijd zonder uitslag

- **Datum:** 24 november 2026
- **Besluit:** voor 1990/91 tot en met 2006/07 vult de import van Wikipedia (`pnpm import:season`, de workflow _Import season_) de uitslag en de status van een wedstrijd uit het archief van de Fansite, maar alleen als die wedstrijd er geen heeft (#1621).
  - **Wat:** een wedstrijd in de Eredivisie of de Eerste divisie met bron `oude-fansite`, status `scheduled` of `result_unknown` en geen doelpunten.
    De import leest de kruistabel van `Eredivisie <seizoen>` of `Eerste divisie <seizoen>` (`readCrossTable`), zoekt de wedstrijd op seizoen, competitie en club (`findMatchesByClub`) en op wie thuis speelde, en zet de doelpunten van sc Heerenveen en de status `played` (`fillResultsFromCrossTables`).
  - **Wat nooit:** een uitslag die er al is, schrijft de import niet over.
    Verschilt hij, dan staat dat in het controleverslag van `import:old-site --report`, zoals voorheen.
    Een uitslag die de redactie zelf invulde (`result_edited`) blijft staan.
    De import zet ook geen `result_set_at`, geen stand na negentig minuten en geen ruststand: de kruistabel heeft ze niet.
  - **Niet te vinden:** een wedstrijd waarvoor de tabel geen uitslag heeft (de club ontbreekt, thuis en uit kloppen niet, of er zijn twee wedstrijden zonder uitslag tegen dezelfde club), of een tabel die niet te lezen is, blijft zoals hij is en krijgt een regel in het logboek.
  - **Herhaalbaar:** een tweede run vindt geen wedstrijd zonder uitslag meer en vraagt Wikipedia niets.
    `import:old-site` maakt zo'n gevulde uitslag niet weer leeg: een wedstrijd zonder gegevens van het archief, waarvan de uitslag gelijk is aan de kruistabel, blijft zoals hij is.
- **Waarom:** het archief van de Fansite gaat voor (10 november 2026), maar een wedstrijd zonder uitslag heeft niets om voor te gaan.
  Wikipedia vult dan alleen een gat.
- **Alternatieven:** Wikipedia gaat overal voor (tegen de beslissing van 10 november); alles met de hand in het beheer zetten (kan, maar het gat komt bij elke nieuwe kopie van de oude gegevens terug); de stap in `import:old-site` zetten (dat is een andere run dan de Wikipedia-import, en de redactie verwacht Wikipedia daar).
- **Later:** zie _Een import zoekt een wedstrijd eerst op datum en club_ (9 november 2026): de zin "De uitslag en de status vult hij niet" geldt niet meer voor een wedstrijd zonder uitslag.
- **Later:** zie _De programmatabel gaat vóór de kruistabel, en het archief gaat nog steeds voor_ (24 november 2026): voor 2006/07 vult de import eerst het programma en daarna de kruistabel, en een uitslag van de lijst met correcties blijft staan, ook als de kruistabel iets anders zegt.
