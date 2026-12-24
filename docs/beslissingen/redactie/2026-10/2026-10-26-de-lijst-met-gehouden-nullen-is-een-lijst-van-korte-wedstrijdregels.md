# De lijst met gehouden nullen is een lijst van korte wedstrijdregels

- **Datum:** 26 oktober 2026
- **Besluit:** `/wedstrijden` krijgt een kaart met de wedstrijden waarin we geen tegendoelpunt kregen, als korte regels (datum, tegenstander en uitslag), met het aantal erbij.
  Het zijn geen volledige wedstrijdregels.
- **Waarom:** de supporter wil zien in welke wedstrijden de verdediging de nul hield, niet alle details die de uitslagen al geven.
  Korte regels houden de zijbalk rustig, en de gegevens staan al in `matches`.
- **Hoe:** de regel is een eigen onderdeel van het designsysteem, `ShortMatch`, en geen uitvoering van `Match`.
  `Match` heeft een competitie, een ronde, een stadion, doelpuntenmakers en de kleur van de uitkomst, en heeft al veel props; een korte uitvoering zou die allemaal moeten uitzetten.
  `ShortMatch` heeft zes props en geen kleur, want in deze lijst hebben alle regels dezelfde soort uitslag.
  De selectie en het aantal komen uit dezelfde wedstrijden die de pagina al haalt (`cleanSheetsOf`), en de knop "Laad 5 meer" werkt zoals op de homepage, met `?nul=` in het adres.
- **Alternatieven:** de volledige wedstrijdregels (veel dubbele informatie naast de uitslagen); alleen een getal zonder lijst (zegt niet welke wedstrijden); een markering in de lijst met uitslagen (de nullen verdwijnen dan tussen de rest); een korte uitvoering van `Match` (maakt `Match` groter).
- **Later:** zie _`ShortMatch` toont de uitkomst met kleur en gewicht, zoals `Match`_ (31 oktober 2026): `ShortMatch` heeft sindsdien wel de kleur van de uitkomst.
  De rest blijft: een eigen onderdeel met zes props, zonder competitie, ronde, stadion of doelpuntenmakers.
- **Later:** zie _Een uitslag van één wedstrijd staat met de thuisclub eerst, ook in `ShortMatch`_ (2 november 2026): de regel noemt sindsdien beide clubs, met de thuisclub en zijn doelpunten eerst, en niet meer alleen de tegenstander met "thuis" of "uit" en de uitslag vanuit onze kant.
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026): `ShortMatch` is sindsdien voor een selectie, zoals deze kaart, en niet voor een volledige lijst.
  De keuze voor de korte regel hier blijft; de reden is nu de regel voor selecties en niet alleen dat de uitslag genoeg is.
- **Later:** sinds 30 november 2026 heeft de kaart bij alle seizoenen geen lijst meer, maar twee zinnen en de zoeklink (#1769).
  Zie _De nul gehouden toont bij alle seizoenen twee zinnen_ in `site/`.
- **Later:** zie _De nul gehouden is een lijst met thuis of uit op de regel_ (24 december 2026, #2546).
