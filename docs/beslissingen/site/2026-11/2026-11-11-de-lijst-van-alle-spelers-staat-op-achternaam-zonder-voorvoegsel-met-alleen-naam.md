# De lijst van alle spelers staat op achternaam zonder voorvoegsel, met alleen naam, linie en jaren

- **Datum:** 11 november 2026
- **Besluit:** de lijst op naam is gesorteerd op achternaam zonder voorvoegsel, dan voornaam, en gegroepeerd onder de beginletter met de regels van `foldLetters`.
  Het overzicht toont per speler alleen de naam, de linie en de jaren (#1138).
  - **Sorteren:** `sortPlayers` in `apps/site/src/players-overview.ts` vergelijkt de gevouwen achternaam en dan de gevouwen voornaam met `Intl.Collator('nl')`.
    Đuričić staat onder D, Ødegaard onder O, Čmovš onder C en Þórisson onder T, zoals hun adres (`slugLetters`).
    Een persoon zonder opgeslagen naamdelen krijgt zijn naam als tekst gesplitst (`splitPersonName`).
  - **De jaren:** een periode van één seizoen is dat seizoen ("2024/25"), een langere periode het eerste jaar tot het jaar waarin het laatste seizoen eindigt ("2013–2017"), en een periode die het huidige seizoen bevat eindigt op "sinds 2024".
    Een gat in de loopbaan geeft twee periodes (`periodsOf`).
  - **Het totaal en het jaar:** het aantal spelers en het eerste jaar komen uit de gegevens: een persoon telt mee als hij een rij in `players` heeft.
  - **Een component voor de rij:** `PlayerList` in het designsysteem is de lijst met rijen (achternaam vet, dan de voornaam, daaronder de regel met de jaren), in één kolom en vanaf 52 rem in twee.
    `BarList` heeft er `wide` bij, voor namen van landen, en `wideOnly`, voor rijen die een telefoon niet toont.
- **Waarom:** supporters zoeken een achternaam zonder "van" of "de", en hetzelfde vouwen van letters maakt het adres en de sortering gelijk.
  Een rij met alleen die drie dingen blijft kort genoeg voor ruim vierhonderd namen.
- **Alternatieven:** sorteren op de naam zoals hij geschreven wordt (Joost van Aken onder J of V); een loopbaanbalk, land en doelpunten in elke rij (te zwaar voor een lijst waarin je zoekt).
