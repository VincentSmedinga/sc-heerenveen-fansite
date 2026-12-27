# De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn

- **Datum:** 16 november 2026
- **Besluit:** een wedstrijd die `scheduled` is, geen verslag heeft en een club, heeft de Voorbeschouwing op het gewone adres tot er uitslaggegevens zijn: een verslag, of een status anders dan `scheduled`, die de import zet samen met de uitslag (#1328).
  - **Eén regel:** `getPreviewMatches` in `src/report-data.ts` bepaalt dat, en de pagina, de adressen voor Programma en de kaart Wedstrijden op de homepage (`getPreviewAddresses`) gebruiken hem.
    De sitemap noemt de pagina niet, en de pagina houdt `noindex` en een beschrijving zonder uitslag.
    Er is geen tijd meer in de regel, dus ook de `now` van de functies is weg.
  - **Na de aftrap** zegt de pagina nog "Voorbeschouwing", met de dag en de aftrap in de kop en streepjes in plaats van een uitslag, en de kaarten blijven staan.
    Dat is voorlopig.
  - **Een verslag wint** zoals voorheen, en een wedstrijd die `played` is zonder verslag heeft nog geen pagina.
- **Waarom:** een wedstrijd die net is begonnen of is afgelopen zonder dat de import een uitslag heeft, moet geen "niet gevonden" geven en Programma moet er niet ineens niet meer naar linken.
- **Nadeel:** een lezer die de pagina tijdens de wedstrijd opent, ziet nog "Voorbeschouwing" en de stand van vóór de wedstrijd.
  Een eigen weergave voor die periode volgt later.
- **Alternatieven:** de pagina laten verdwijnen bij de aftrap, zoals #1316 deed; een aparte fase "bezig" zonder verslag.
- **Later:** vervangt _Elke geplande wedstrijd heeft een pagina op het gewone adres, de Voorbeschouwing_ (16 november 2026) waar die zegt dat de pagina tot de aftrap bestaat.
- **Later:** zie _Elke gespeelde wedstrijd zonder verslag heeft een kleine pagina_ (27 december 2026, #2744): een gespeelde wedstrijd zonder verslag heeft nu een pagina.
