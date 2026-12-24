# Een zoeklink onder een kaart heet "Alle … wedstrijden …" en staat onderaan

- **Datum:** 30 november 2026
- **Besluit:** elke link onder een kaart naar de zoekpagina is een `CardLink` aan het eind van de kaart, met het aantal wedstrijden in de naam en een vergrootglas erachter (#1763).
  - Bij één wedstrijd heet hij "De wedstrijd …".
  - Hij staat na de inhoud van de kaart en na de knop "Laad … meer".
  - Dit geldt ook voor de link onder de kaart Op deze dag, die nu "Alle … wedstrijden in <maand>" heet.
  - `CardLink` kiest het vergrootglas zelf voor elk pad op de site dat op `/zoeken` eindigt, dus ook voor "Meer nieuws over …".
- **Waarom:** zo herken je de link op elke kaart, en zie je vooraf dat je bij de zoekresultaten uitkomt.
- **Alternatieven:** "Toon de …" houden; de link direct onder het cijfer laten staan; een vergrootglas ook achter elke gelinkte rij in een tabel.
