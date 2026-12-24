# Op papier staan de helften van het verloop en de wissels niet in een grid

- **Datum:** 14 december 2026
- **Besluit:** op papier zijn de blokken van het verloop van een wedstrijd gewone blokken, en de wissels van een team ook (#2141).
  Is het verloop 40 rem breed of breder, dan zweeft de eerste helft en staat de tweede ernaast in de gewone stroom.
  Verlenging begint daaronder, onder beide helften.
  De wissels van twee teams staan vanaf 22 rem naast elkaar als de cellen van een tabel.
  Een kop en een lijst met een regel per speler staan daarin onder elkaar, met een marge in plaats van `gap`.
  De regels staan in `hf.print` en een `@supports`-regel zorgt dat Firefox ze niet leest: die houdt zijn eigen vorm.
  Onder de legenda van het veld krijgt elke regel 4 pixels ruimte boven en onder, voor de ring om de voorbeeldschijf.
- **Waarom:** Safari houdt een regel niet heel in vakken naast elkaar die kolommen van een grid zijn, ook niet in twee floats.
  Op 8 van de 19 wedstrijdpagina's op acceptatie sneed het vel een regel van het verloop door, op 6 een wissel of een kop en op 2 de ring van de schijf.
  Chrome schoof het grid met twee kolommen in zijn geheel naar het volgende vel en liet de kop Verloop alleen achter, op 2 van de 19.
  Een float met een blok ernaast, en een tabel, houden de regel in Safari wel heel; in 48 afdrukken die een stuk omhoog of omlaag stonden, sneed er geen één door.
- **Nadeel:** op een wedstrijd kost dit soms een vel meer.
  Op acceptatie ging dat om 1 van de 19 pagina's, in Safari, en minder in Chrome.
  Een nieuw blok met regels dat naast een ander staat, moet dit ook doen, en geen test ziet of het ontbreekt.
- **Alternatieven:** alles onder elkaar (kostte in de proef 2 van 6 pagina's een vel meer); alleen de kop Verloop bij het grid houden (Safari sneed dan nog steeds); Firefox dezelfde regels geven (de tabel van de wissels sneed daar nog een keer, terwijl Firefox nu schoon afdrukt).
- **Later:** 23 december 2026 (#2452): voor het verloop is er geen float en geen eigen vorm voor papier meer: het zijn de kolommen van het scherm.
  Safari drukt geen CSS-kolommen af en geeft daar één kolom.
  De regels voor de wissels blijven.
