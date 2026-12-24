# De afbeelding van een kaart met een uitgeklapte tabel wordt zo breed als de tabel nodig heeft

- **Datum:** 1 december 2026
- **Besluit:** heeft de bezoeker op een kaart een tabel uitgeklapt, dan wordt de afbeelding zo breed als die tabel nodig heeft (#1852).
  Woorden, datums en getallen blijven heel: een regel breekt alleen bij een spatie of een streepje.
  Een kaart zonder uitgeklapte tabel geeft dezelfde afbeelding als eerst.
- **Waarom:** wie de tabel uitklapt, wil die kolommen op de afbeelding, en een afbeelding moet zonder de pagina te lezen zijn.
  Een plaatje kan niet schuiven, dus de eerste kolom werd op een telefoon zo smal dat een datum in stukjes brak.
- **Alternatieven:** de extra kolommen niet in de afbeelding zetten (ze toont dan minder dan het scherm); de afbeelding laten zoals ze is tot #723.
- **Keuzes bij het bouwen (14 december 2026):**
  - **Uitgeklapt** is een tabel in een open `Disclosure`, of een tabel waarvoor "Toon meer" aanstaat.
    Een andere tabel telt niet, ook niet als een breed scherm al haar kolommen toont.
  - **De kolommen van het scherm:** in een open uitklapper staan op de afbeelding de kolommen die het scherm toont.
    Op 1280 pixels viel bij Toeschouwers de kolom Competitie weg: het scherm toont haar daar zonder knop, maar de kaart op de afbeelding is smaller.
  - **Ruimte voor de rijkop:** een tabel die breder is dan de kaart, houdt 10em voor de rijkop, zodat een datum als "26 september 2026" op één regel blijft.
    Anders kreeg een datum een woord per regel, omdat zo'n tabel elke kolom zo smal mogelijk maakt.
    Elke rij op één regel was het alternatief: de afbeelding is dan breder, en de letters zijn op een telefoon kleiner.
  - **Verbreden** gebeurt in de kopie van de kaart buiten beeld (`openTables.ts`), in stappen.
    Een bredere kaart kan twee tabellen naast elkaar zetten, en dan is er opnieuw ruimte nodig.
    Het podium eindigt nu een schermbreedte vóór het begin van de pagina, zodat het ook breed nooit in beeld komt.
- **Later:** ook een kaart zonder uitgeklapte tabel kan nu een bredere afbeelding geven: zie _Op de afbeelding van een kaart breekt geen naam middenin_ (16 december 2026).
