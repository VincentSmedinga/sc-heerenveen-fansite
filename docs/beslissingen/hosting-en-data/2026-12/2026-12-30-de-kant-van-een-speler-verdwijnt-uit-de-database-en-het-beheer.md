# De kant van een speler verdwijnt uit de database en het beheer

- **Datum:** 30 december 2026
- **Besluit:** we halen `persons.side`, het veld Kant en de quiz weg (#2982).
  De waarden die er staan, bewaren we niet.
  Het deel "Linie en kant" van het formulier van een persoon heet weer "Linie".
  De pagina met de vaste plaatsen blijft, zonder link naar de quiz.
  De regels "kant: … → …" die al in het logboek staan, blijven staan.
- **Waarom:** niets leest de kant.
  Links en rechts in een opstelling komen uit de volgorde van de spelers in elke linie.
  Op de kopie van acceptatie van 30 december 2026 hebben 4 van de 2562 personen een kant.
- **Gevolg:** de oude code kan niet met de database na deze migratie werken.
  Teruggaan gaat met een dump, zoals onder _Teruggaan_ in `docs/productie.md`.
- **Alternatieven:** alles houden voor later (een veld en een quiz om te onderhouden zonder dat iemand de uitkomst ziet); alleen de quiz weghalen (een veld dat niemand invult); de opstellingen de kant laten lezen (nieuw werk, terwijl de volgorde al links en rechts geeft); de waarden apart bewaren (4 waarden zonder gebruiker).
