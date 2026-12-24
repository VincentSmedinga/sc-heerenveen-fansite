# In de tabellen met de uitslagen van de club is het doelsaldo D, en staat P vóór D

- **Datum:** 2 november 2026
- **Besluit:** in `tableColumns` is het doelsaldo **D** en niet S, en P staat in elke tabel vóór D (#640).
  - **D heeft twee woorden:** doelsaldo in de tabellen met de uitslagen van de club, doelpunten in de tabellen van de spelers (`TopScorersTable`).
    Geen tabel heeft beide.
    De naam voor een schermlezer blijft het hele woord, "doelsaldo", en een sorteerknop heet "D doelsaldo".
  - **DV, DT en DS** komen alleen als een tabel de doelpunten voor, tegen en het saldo tegelijk toont.
    Geen tabel doet dat nu, dus ze zijn er niet.
  - **De volgorde:** P staat vóór D.
    De punten zijn de eerste maatstaf, het doelsaldo de tweede, zoals in elke stand.
    De regel staat in de documentatie van `tableColumns`, en een test legt de volgorde vast van de lijst met tegenstanders, `RecordTable`, `StandingsTable` en de tabellen over het verloop.
  - **`RecordTable`, `DataTable` in de lijst van tegenstanders en de verhalen** nemen D uit `tableColumns`; `signedNumber` schrijft het saldo met een teken.
- **Waarom:** de projecteigenaar verwacht in een tabel met uitslagen nooit twee soorten D, en D is het doelsaldo of de doelpunten zoals G gespeeld of gelijk is.
  Eén letter per maat houdt de tabellen gelijk, en een tweede soort D komt niet in dezelfde tabel voor.
  Het saldo vraagt geen eigen letter als geen tabel het naast de doelpunten toont.
- **Nadeel:** D heeft twee woorden, naast G.
  Alleen de tabel en de regel eronder maken het verschil voor wie ziet.
  Een tabel die ooit doelpunten én saldo toont, heeft nieuwe letters nodig.
- **Alternatieven:** S voor het doelsaldo houden (de projecteigenaar wilde D); DS voor het saldo nu al (geen tabel toont de doelpunten ernaast); de volgorde per tabel laten kiezen (dan komt de fout terug).
