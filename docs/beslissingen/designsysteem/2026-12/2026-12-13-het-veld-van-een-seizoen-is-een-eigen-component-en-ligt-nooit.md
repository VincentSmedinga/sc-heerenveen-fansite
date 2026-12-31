# Het veld van een seizoen is een eigen component en ligt nooit

- **Datum:** 13 december 2026
- **Besluit:** `SeasonPitch` tekent onze helft rechtop, met `PitchLines`, `PlayerDisc` en `pitchLayout` van het wedstrijdveld (#2074).
  Het heeft een eigen container, dus het gaat niet liggen op een brede kaart.
  De tabel per plek is `SeasonPitch.Table`.
  Die schuift in haar eigen blok als ze niet past, en breekt een naam alleen tussen de woorden.
- **Waarom:** `MatchPitch` gaat over één wedstrijd, met merken, wissels en een tweede ploeg.
  Op een telefoon met tekst op 200% is de tabel breder dan de kaart, en de pagina mag niet opzij schuiven.
- **Alternatieven:** een stand van `MatchPitch` (nog een reeks uitzonderingen in een groot component); de tabel als `DataTable` in de site (die kent geen groepen van rijen); de kolommen laten afbreken (de koppen en namen breken dan in losse letters).
- **Later:** zie _Onder het seizoensveld staan de plekken met concurrentie als balken_ (30 december 2026): `SeasonPitch.Table` is weg; het veld blijft een eigen component.
