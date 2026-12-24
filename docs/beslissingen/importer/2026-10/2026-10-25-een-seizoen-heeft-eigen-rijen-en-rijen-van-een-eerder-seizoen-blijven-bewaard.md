# Een seizoen heeft eigen rijen, en rijen van een eerder seizoen blijven bewaard

- **Datum:** 25 oktober 2026
- **Besluit:** elke wedstrijd en elke regel van de stand hoort bij een seizoen, dat op 1 juli begint (`2026/27`).
  De import leest alleen het lopende seizoen en laat rijen van eerdere seizoenen staan.
  Pagina's en blokken tonen alleen het lopende seizoen.
  `seasonOf` en `seasonStart` staan in `@fansite/db/season`, zodat de importer, de seed en de site hetzelfde seizoen kiezen.
- **Waarom:** bewaren kost bijna niets, en #39 (de geschiedenis) en een mogelijk archief beginnen dan met gegevens die er al zijn.
  Een nieuw seizoen hoeft niets te wissen.
- **Alternatieven:** de rijen bij elk nieuw seizoen vervangen (eenvoudiger, maar de uitslagen van een afgelopen seizoen zijn dan weg).
- **Later:** zie _Een seizoen heeft een eigen adres, `/wedstrijden/2025-26`, en een kiezer die zonder JavaScript werkt_: `/wedstrijden` en de statistieken tonen nu ook een eerder seizoen, op een adres van dat seizoen.
  Het lopende seizoen blijft op `/wedstrijden`, en de homepage toont alleen het lopende seizoen.
- **Later:** zie _Een eerder seizoen wordt eenmalig geïmporteerd met een opdracht, zonder selectie_.
  De uurlijkse import leest nog altijd alleen het lopende seizoen, en de rijen van eerdere seizoenen blijven bewaard.
  Alleen de opdracht `pnpm run import:season` leest een afgelopen seizoen.
