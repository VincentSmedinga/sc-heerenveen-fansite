# Een verzoek zonder `Accept-Language` telt niet

- **Datum:** 23 november 2026
- **Besluit:** een verzoek dat geen `Accept-Language` meestuurt, is geen bezoeker en geen weergave.
  Het telt als reden `geen-taal`, na `bot` en voor `niet-volgen`.
- **Waarom:** elke gewone browser stuurt hem.
  Bots die zich als Chrome voordoen, laten hem vaak weg.
  We lezen alleen een header die al in het verzoek zit.
- **Alternatieven:** ook eisen dat `Sec-Fetch-*` aanwezig is (oudere Safari stuurt die niet, dus echte bezoekers vallen af; later toevoegen als de tellers van `geen-taal` laten zien dat het nodig is); verzoeken van datacenters weglaten (vraagt een lijst van adressen en bewaart meer).
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): er is geen teller meer om een verzoek van uit te sluiten.
