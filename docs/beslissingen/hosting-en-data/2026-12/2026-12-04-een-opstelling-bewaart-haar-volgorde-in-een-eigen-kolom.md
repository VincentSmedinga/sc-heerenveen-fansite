# Een opstelling bewaart haar volgorde in een eigen kolom

- **Datum:** 4 december 2026
- **Besluit:** `match_appearances` krijgt de kolom `place`, de plek van een speler in de opstelling van zijn team, vanaf 1 (#1937).
  Elke schrijver vult haar: de importer van het archief in de volgorde van het archief en Beheer in de volgorde van het formulier.
  De verslagen uit de bestanden van TheStatsAPI en van Wikipedia krijgen de volgorde van het verslag zelf, per team.
  De stap `jubileumboek` volgt met de import van het jubileumboek.
  De lezers sorteren op het team (wij eerst), dan op `place` en dan op id.
  De migratie `0133_add_appearance_place` nummert de rijen die er al zijn per wedstrijd en team op id, zodat geen pagina verandert door de migratie alleen.
- **Waarom:** de pagina tekende de spelers in de volgorde van hun id.
  Na een nieuwe schrijfwijze van een naam verwijderde de importer de rij van die speler en voegde een nieuwe toe, en dan stond hij achteraan.
  In 127 wedstrijden van het archief stond zo minstens één speler in de verkeerde linie.
  De volgorde hoort bij het verslag, en een eigen kolom kan geen schrijver meer breken door een rij opnieuw toe te voegen.
- **Alternatieven:** de importer laat alle rijen van een wedstrijd opnieuw maken als de volgorde niet klopt (raakt doelpunten, kaarten en wissels die naar de rijen wijzen, en voorkomt het volgende geval niet).
  De redactie slaat elk verslag opnieuw op (honderden wedstrijden, en het formulier toonde dezelfde verkeerde volgorde).
  Laten zoals het is.
- **Later:** sinds 20 december 2026 draait de importer van het archief bij een formatie elke linie van onze basisspelers om (#2221, zie _De import van het archief draait elke linie van een formatie om_ in `importer/`).
