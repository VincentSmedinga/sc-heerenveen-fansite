# Late doelpunten en doelpunten in blessuretijd staan onder Doelpunten per kwartier

- **Datum:** 6 november 2026
- **Besluit:** twee regels onder de tabel van de kaart Doelpunten per kwartier: "Na de 80e minuut" en "In blessuretijd", voor ons en tegen ons, volgens de schakelaar (#783).
  - **Telling:** `lateGoalsOf` in `src/matches.ts` telt in dezelfde wedstrijden als de kaart zelf (gespeeld, met bekende doelpunten, de competitie en bij Alle wedstrijden de beker).
    Na de 80e minuut is vanaf minuut 81: 80 telt niet, 81 wel, en 90+3 en een doelpunt in de verlenging ook.
    In blessuretijd is een doelpunt met toegevoegde tijd: 45+1, 90+3 en 105+1.
    Een doelpunt zonder toegevoegde tijd telt alleen voor zijn minuut, want Wikipedia noemt die niet altijd, en de kaart zegt niet dat de blessuretijd volledig is.
    90+3 telt in beide regels.
    Een doelpunt telt voor de club die ervan profiteert (`ours`), en minuut 0 telt niet.
  - **Verlenging:** de tabel laat de verlenging weg en de twee regels niet.
    De zin onder de kaart zegt dat nu: "Doelpunten in de verlenging tellen niet mee in de tabel, wel in de twee regels erboven."
  - **Weergave:** twee regels gewone tekst, in die volgorde, met 0 als er geen doelpunt is ("Na de 80e minuut: 0 voor, 0 tegen").
    De tabel en de diagrammen veranderen niet.
- **Waarom:** de gegevens staan er al, en een extra kaart voor twee getallen zou de pagina drukker maken.
  80 is de grens die supporters "laat" noemen.
- **Alternatieven:** een eigen kaart.
  Een lijst van de late winnende doelpunten (groter, een ander issue).
  De grens bij de 85e minuut.
- **Later:** dit vult _De kaart Doelpunten per kwartier telt de doelpunten van de wedstrijden met bekende minuten_ (`redactie/`) aan: de blessuretijd (`stoppage_minutes`) doet voor de kwartieren nog niet mee, maar telt wel in de regel "In blessuretijd", en de verlenging blijft buiten de tabel maar telt in de twee regels.
- **Later:** sinds 30 november 2026 staan de twee regels als twee zinnen in één alinea, en de zin over de verlenging zegt "de twee zinnen erboven" (#1766); zie _Losse zinnen aan het eind van een kaart zijn één alinea_ in `redactie/`.
- **Later:** zie _Een wedstrijd telt in Doelpunten per kwartier pas als van elk doelpunt de minuut bekend is_ in `redactie/` (30 november 2026): de twee regels tellen in dezelfde wedstrijden als de kaart, dus alleen met elke minuut bekend.
