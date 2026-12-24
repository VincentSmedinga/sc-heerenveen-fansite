# Drie kolommen erbij in `tableColumns`, elk met een eigen pictogram

- **Datum:** 21 december 2026
- **Besluit:** `tableColumns` heeft `playingTimeShare` ("aandeel speeltijd"), `wholeMatches` ("volle wedstrijden") en `substituteGoals` ("doelpunten als invaller"), en `MatchIcon` heeft voor elk een pictogram met dezelfde naam (#2307).
  De eigen kolommen van de kaarten Minuten, Negentig minuten en Invallers die scoorden in `ReportFiguresCards.tsx` vervallen: de kaarten gebruiken de gedeelde regels.
  - **Aandeel speeltijd:** de klok van `minutes`, met kroon en ring maar zonder wijzer, en daarin een deel gevuld, van twaalf uur met de klok mee en met ruimte tot de ring.
    Het verschilt van `minutes` door de vulling.
  - **Volle wedstrijden:** een 90 in een ring, met lijnen getekend en niet als tekst, zodat er geen lettertype nodig is.
    De cijfers zijn iets dunner (1,1) dan de ring (1,2).
  - **Doelpunten als invaller:** de bal van `goalsFor` met een groene badge, met een pijl omhoog in plaats van het plusteken.
    Het nieuwe teken `arrowUp` heeft dezelfde dikte als de andere tekens.
    De pijl verschilt op 16 pixels alleen van het plusteken van `goalsFor`; de projecteigenaar koos deze tekening met die kennis.
  - **Kleuren:** alleen de bestaande klassen en tokens, dus ook in donker en bij geforceerde kleuren zoals de andere pictogrammen.
  - **Woorden:** de pictogrammen zijn versiering, en de kop en de legenda zeggen het hele woord.
- **Waarom:** de tabel met alle spelers toont de drie kolommen, en de kaarten hadden ze al als eigen kolom met een leenpictogram (`started`, `minutes`, `goal`).
  Eén lijst houdt woord en pictogram bij elkaar (_Alle tabellen gebruiken één stel afkortingen voor hun kolommen_).
- **Alternatieven:** de eigen kolommen houden en in de tabel herhalen (twee woorden voor één ding); een voortgangsbalk voor het aandeel (geen teken van tijd); een veld met een klokje voor volle wedstrijden (druk op 16 pixels); een pijl met een kleine bal ernaast voor invallers (de projecteigenaar koos de badge).
