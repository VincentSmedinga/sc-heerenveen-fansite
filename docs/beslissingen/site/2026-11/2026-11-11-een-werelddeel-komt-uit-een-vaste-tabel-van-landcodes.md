# Een werelddeel komt uit een vaste tabel van landcodes

- **Datum:** 11 november 2026
- **Besluit:** één vaste tabel in `packages/shared` (`continents.ts`), één werelddeel per land van `countryCodes`, en de kaart "Per werelddeel" op `/spelers/overzicht/land` telt daarmee de spelers (#1141).
  - **UEFA:** een land dat in twee werelddelen ligt hoort bij het werelddeel van zijn voetbalbond: Turkije, Rusland, Cyprus, Georgië, Armenië, Azerbeidzjan, Kazachstan en Israël zijn Europa.
    Midden-Amerika en het Caribisch gebied horen bij Noord-Amerika.
  - **Onbewoond:** Antarctica en Heard en McDonaldeilanden zijn Oceanië, Bouvet en de Franse Zuidelijke Gebieden zijn Afrika, Zuid-Georgia is Zuid-Amerika, omdat het er zes moeten zijn.
  - **Onbekend:** een speler zonder land telt in geen werelddeel, en een regel onder de lijst zegt hoeveel dat er zijn.
  - **De lijst:** aflopend op aantal, bij gelijk aantal op naam, een werelddeel zonder spelers met 0, in twee kolommen (`List` met `columns`).
  - **De test:** elke landcode die de pagina kent staat in de tabel, en geen code staat er twee keer.
  - **De kaart "Ze komen uit het noorden":** de titel was "Uit het noorden", en het anker volgt de titel: `ze-komen-uit-het-noorden`, zonder oud anker ernaast.
- **Waarom:** we bewaren alleen een land per persoon, en een tabel van circa 250 codes is kleiner dan een nieuwe kolom in de database.
- **Alternatieven:** een werelddeel uit Wikidata halen; een land in twee werelddelen laten meetellen.
