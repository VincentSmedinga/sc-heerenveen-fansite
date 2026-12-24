# Een uitslag van één wedstrijd staat met de thuisclub eerst, ook in `ShortMatch`

- **Datum:** 2 november 2026
- **Besluit:** `ShortMatch` noemt beide clubs in de volgorde van de wedstrijd, de thuisclub eerst, met de uitslag ertussen en het getal van de thuisclub eerst, zoals `Match` (#624).
  Een uitwedstrijd die wij met 3–0 winnen staat dus als "Testdorp FC 0–3 sc Heerenveen".
  - **De regel:** de dag, dan `<club> <uitslag> <club>`.
    De props blijven `goalsFor` en `goalsAgainst` (vanuit sc Heerenveen) en `home`; het onderdeel zet de getallen zelf in de volgorde van de wedstrijd, zoals `sides` in `Match`.
    Elke plek waar `ShortMatch` staat (Uitslagen, De nul gehouden, Reeksen, Uitersten en de pagina van een club) is daardoor goed, zonder wijziging in de site.
  - **"thuis" en "uit"** staan niet meer in de regel: de volgorde zegt het al, en de regel wordt er niet drukker van.
  - **De naam van sc Heerenveen** staat vet, zoals in `Match`, zodat een lezer onze eigen club ziet, aan welke kant hij ook staat.
  - **Een schermlezer** hoort dezelfde volgorde met de namen: "Testdorp FC 0 tegen 3 sc Heerenveen".
    De cijfers blijven voor het oog (`aria-hidden`), en de tekst voor een schermlezer staat ertussen, net als in `Match`.
  - **De kleur van de uitkomst en het gewicht** blijven vanuit sc Heerenveen (`outcomeOf(goalsFor, goalsAgainst)`): groen bij winst, ook als de uitslag "0–3" is.
    De klassen (`hf-match-win`, `-loss` en `-draw`) veranderen niet.
  - **Lange namen** breken in de regel op een spatie, zoals in `Match`; het getal blijft in één stuk (`white-space: nowrap`), dus een smalle kaart scrolt niet zijwaarts.
  - **Niet veranderd:** totalen van doelpunten die geen uitslag zijn, zoals "D doelpunten (voor–tegen)" in Alle tegenstanders en de kolommen Doelpunten voor en Doelpunten tegen, blijven vanuit sc Heerenveen: ze tellen over meer wedstrijden.
    Ook de importer houdt zijn Engelse regels voor het logboek en de vergelijking van wijzigingen (`describeState`, `check-wikipedia`) zoals ze zijn: ze zijn voor de beheerder, en `describeState` is een opgeslagen waarde die vergeleken wordt.
- **Waarom:** zo lezen supporters een uitslag in de krant, bij de bond en bij Wikipedia, en de kaart Uitslagen met `Match` doet het al.
  Een uitslag die een keer wel en een keer niet omgedraaid is, kost de lezer elke keer een denkstap.
  De kleur blijft vanuit onze club, want de lijsten gaan over onze club.
- **Alternatieven:** de uitslag vanuit sc Heerenveen laten staan met "thuis" of "uit" erbij (zoals voorheen); alleen de kleur van de uitkomst laten zeggen wie won; de kleur van de thuisclub (dan is een uitzege rood, wat verkeerd leest).
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026): de lijst van de kaart Wedstrijden op de pagina van een club heeft sindsdien geen `ShortMatch` meer; de grootste overwinning en nederlaag onder Onze uitslagen blijven er een.
