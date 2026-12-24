# Een smalle kolom van `InputTable` is zo breed als het woord van zijn label

- **Datum:** 7 december 2026
- **Besluit:** in een kolom met `width: 'narrow'` tellen de rasters van het veld de breedte van het label mee, en het label krijgt geen afbreekstreepje (#1998).
  De kolom is dan zo breed als het label, zoals "Rugnummer", en nooit smaller dan 4,5 rem.
- **Waarom:** de rasters van `Field` mogen sinds #1791 krimpen tot niets (`minmax(0, 1fr)`), zodat een veld bij grote tekst op een telefoon smal genoeg wordt.
  Daardoor zag `min-content` het label niet meer, bleef de kolom 4,5 rem (72 pixels) en brak "Rugnummer" (89 pixels) midden in het woord.
  Gemeten met de tekst van de browser op 200% staat het label nu op één regel: 178 pixels, op 320 en 360 pixels breed en op een breed scherm.
- **Alternatieven:** het label laten afbreken met een streepje bij grote tekst op een telefoon ("Rugnum-mer"); de kolom breder maken voor alle velden (een minuut heeft dat niet nodig).
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): op één regel is een smalle kolom 3,75 rem, en breekt een lange kolomnaam met een streepje.
