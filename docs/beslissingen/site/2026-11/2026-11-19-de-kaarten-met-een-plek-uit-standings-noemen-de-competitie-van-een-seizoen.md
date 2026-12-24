# De kaarten met een plek uit `standings` noemen de competitie van een seizoen buiten de Eredivisie

- **Datum:** 19 november 2026
- **Besluit:** `clubPlacesOf` geeft de competitie van het seizoen mee, en de kaart "De plek van … en de onze" schrijft die bij beide plekken, zoals de tabel van Seizoen voor seizoen.
  Hebben alle seizoenen de Eredivisie, dan blijft de regel "Alleen de Eredivisie"; anders staat er dat de plekken die van de Eredivisie zijn, tenzij de competitie erbij staat.
  Ook de kerncijfer "plek" bovenaan Cijfers van een seizoen zegt de competitie van de stand ("2e plek, in de Eerste divisie"), en de kaart `LeaguePlaceCard` (nu niet op een pagina) noemt haar in het label, het bijschrift en de laatste regel.
  De overige lezers van `standings` blijven zoals ze zijn: ze gebruiken alleen het huidige seizoen of wedstrijden (de kaart per ronde en de laatste overwinning).
- **Waarom:** dezelfde verkeerde lezing doet zich daar voor, want zowel onze plek als die van de club komt uit de Eerste divisie.
- **Alternatieven:** alleen de kaart Seizoen voor seizoen aanpassen en de andere in een apart issue doen.
- **Later:** sinds 30 november 2026 staat de competitie niet meer bij de plek, maar in een voetnoot, en zegt de regel "tenzij de voetnoot iets anders zegt" (#1766).
  Zie _Uitleg bij een rij is een voetnoot met een sterretje_ in `designsysteem/`.
