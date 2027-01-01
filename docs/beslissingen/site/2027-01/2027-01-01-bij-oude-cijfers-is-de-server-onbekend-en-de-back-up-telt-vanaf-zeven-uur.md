# Bij oude cijfers is de server onbekend, en de back-up van vannacht telt vanaf zeven uur

- **Datum:** 1 januari 2027
- **Besluit:** zo bepaalt de startpagina van Beheer wat mis is met de server (#3064).
  - **Cijfers ouder dan een uur** zijn zelf de storing.
    Geheugen, opslag en back-up zijn dan onbekend.
    Een mislukte import blijft staan.
  - **Een back-up ontbreekt** als er vanaf 7 uur geen dump van vandaag is.
    Vóór 7 uur is een dump van gisteren goed.
  - **Bij geheugen en opslag** noemt Te doen wanneer er gemeten is, niet sinds wanneer ze te vol zijn.
- **Waarom:** oude cijfers zeggen niets over nu.
  Om 7 uur gaat ook het dagrapport weg, dat de back-up van vannacht noemt.
  De tabel bewaart alleen de laatste meting, en een geschiedenis vraagt een migratie.
- **Alternatieven:** de oude cijfers blijven tonen als storing, of per onderwerp bewaren sinds wanneer iets mis is.
