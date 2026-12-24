# Een doorverwijzing op Wikipedia is hetzelfde artikel, dus dezelfde club

- **Datum:** 3 november 2026
- **Besluit:** de import behandelt de titel van een artikel dat een doorverwijzing is als het artikel waar hij naar verwijst (#680).
  Hij vraagt dat per titel één keer aan Wikipedia en onthoudt het antwoord in de tabel `club_pages`.
  - `club_pages` heeft een rij per titel (`page`, uniek) met de club (`club_id`).
    `clubs.wikipedia_page` is de titel van het echte artikel, na de doorverwijzingen, en staat ook in de tabel.
  - Een titel die niet in `club_pages` staat en van geen club het artikel is, vraagt de import één keer op met de bestaande fetcher: dezelfde User-Agent, `robots.txt` en alleen `/wiki/<titel>?action=raw`.
    Dat gebeurt vóór de transactie van het seizoen.
  - Begint de tekst met `#REDIRECT` of `#DOORVERWIJZING` (hoofdletters tellen niet mee), dan is het doel de titel tussen `[[` en `]]`, zonder `|…` of `#…`.
    Een doel dat zelf een doorverwijzing is, volgt de import ook, hoogstens drie keer.
    Een doel dat al in `club_pages` staat, kost geen verzoek.
  - De import bewaart niets uit de tekst van een artikel, alleen of de titel een doorverwijzing is en naar wat.
  - Faalt een verzoek (netwerk, status, `robots.txt`), dan maakt de import geen club op een gok: de run van het seizoen valt, en een volgende run probeert het opnieuw.
  - De titels van de Europa League-wedstrijden van 2012/13 zijn titels van de Nederlandse Wikipedia, want de reader zet de Engelse namen om (`europaLeagueClubs`).
    Alle verzoeken gaan dus naar de Nederlandse Wikipedia.
  - Twee clubs die elk een eigen artikel hebben dat geen doorverwijzing is, blijven twee clubs: `Excelsior Maassluis` is een andere club dan `Excelsior Rotterdam`.
- **Waarom:** "één artikel is één club" klopt alleen als doorverwijzingen meetellen.
  Zonder dat werden `AZ Alkmaar` en `SBV Excelsior` extra clubs (3 november 2026, na #667): de pagina Tegenstanders toonde twee rijen met dezelfde naam, en de pagina van een tegenstander telde maar een deel van de wedstrijden.
  De oudere seizoenen van #414 hebben veel meer oude namen en titels, en een lijst die we met de hand bijhouden, loopt daar altijd achter.
- **Nadeel:** een titel die niet bestaat (404), zoals een rode link naar een club, laat de run van het seizoen vallen in plaats van een club zonder artikel te maken.
  Eenmalig komen er ongeveer 55 verzoeken bij voor de titels die er al zijn.
  De slugs `az-2` en `excelsior-rotterdam-2` vervallen zonder omleiding, want er zijn nog geen openbare links (zie #33).
- **Later:** voor een persoon bewaart de import ook niets uit de tekst van een artikel, tot #715 de voor- en achternaam uit de tekst haalt.
  Een titel zonder artikel (404) en een mislukt verzoek vallen daar anders uit dan hier: zie _Een titel wordt één keer opgevraagd, en een mislukt verzoek is een waarschuwing_.
- **Alternatieven:** de lijst `clubFullNames` uitbreiden met titels van artikelen (geen verzoeken en geen tabel, maar elk nieuw paar blijft een dubbele club tot iemand het ziet); doorverwijzingen alleen controleren bij het zoeken naar dubbele clubs (de club bestaat dan al en de pagina's tonen hem dubbel); een titel zonder artikel als 404 laten doorgaan (dat is een gok, en een fout valt op).
- **Later:** de import bewaart voor een persoon sinds #715 ook de naam in delen, uit de sorteersleutel van zijn artikel en niet uit de tekst van een link; zie _De import leest de naam van een persoon uit de sorteersleutel van zijn artikel_ hieronder.
