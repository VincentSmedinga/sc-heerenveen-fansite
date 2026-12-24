# Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen

- **Datum:** 10 november 2026
- **Besluit:** noemt een wedstrijd op Wikipedia een doelpuntenmaker van ons met een link naar zijn pagina, en staat hij niet bij de spelers van dat seizoen, dan maakt de import hem als speler (#1024).
  Een naam zonder link blijft een waarschuwing en maakt geen speler.
  Op de site staat hij als elke speler, zonder markering en zonder extra bronvermelding.
  Dit zijn de keuzes bij het bouwen.
  - **De speler:** `adoptScorers` in `apps/importer/src/import-matches.ts` maakt de rij, met de bron `doelpunten`, de pagina van de link en de persoon van die pagina.
    De naam is de titel van de pagina zonder de toevoeging tussen haakjes (`nameOfTitle`), want het doelpunt zelf noemt vaak alleen de achternaam.
    Een positie, een rugnummer en een land heeft hij niet.
  - **De persoon:** de import vraagt de persoon aan `createPersonBook`, zoals de selectie dat doet.
    Hoort de pagina al bij een persoon, dan krijgt de speler die persoon.
    Heeft de pagina nog geen persoon, omdat Wikipedia niet antwoordde, dan wacht het doelpunt op een volgende run.
    Heeft een andere speler van het seizoen dezelfde persoon of dezelfde naam, dan komt er geen tweede rij en blijft het doelpunt een waarschuwing.
  - **Wanneer:** nadat de run de wedstrijden heeft geschreven, in dezelfde transactie, bij de uurlijkse import en bij `import:season`.
    De import kijkt naar de doelpunten zoals ze dan in `match_goals` staan.
    Een doelpunt van een wijziging die wacht, of van een pagina die als geheel wordt vastgehouden, maakt dus geen speler.
    Hij komt er pas als de wijziging is overgenomen.
    Daarna krijgt elk bewaard doelpunt zonder speler de speler die `playerLinker` nu vindt, ook een doelpunt met alleen zijn achternaam.
  - **Welke wedstrijden:** alleen de wedstrijden met de bron `wikipedia`.
    Een seizoen met wedstrijden van de oude fansite doet niet mee: die spelers komen van de oude fansite.
    Een wedstrijd waarvan de redactie de doelpunten invulde (`goals_edited`), doet niet mee zolang die invoer er is.
    De import vergelijkt de invoer dan met de pagina zoals die is, en een doelpunt dat de redactie op naam invulde blijft hetzelfde doelpunt (`judgeGoals`).
    Vulde de redactie alleen de aftrap, de uitslag of de gegevens in, dan doet de wedstrijd wel mee.
  - **Later in de selectie:** staat hij later in de tabel van de selectie, dan krijgt hij die rij en houdt hij zijn `id`.
    `storePlayers` in `import-squad.ts` en in `import-past-squad.ts` vinden hem op zijn pagina, zijn naam of zijn persoon (`scorersByPerson`), en de bron wordt de betere bron.
    Op de persoon zoeken ze alleen bij een rij met de bron `doelpunten`, voor een tabel die een andere titel van zijn pagina linkt.
  - **Niet in de selectie:** zolang de tabel hem niet heeft, blijft hij `in_squad` en krijgt hij geen `left_squad_at`.
    De eerste goede lezing van de selectie haalt hem ook niet weg.
  - **Het logboek:** één regel per run, zoals `Matches 2022/23: 1 player added from a goal: Pelle van Amersfoort`.
- **Waarom:** de lijst van de selectie op Wikipedia loopt achter, en de pagina zegt wie de persoon is.
  Zo miste Pelle van Amersfoort in 2022/23, terwijl beide Wikipedia's hem bij drie doelpunten noemen.
  Wedstrijd 183 had daardoor een doelpunt zonder speler.
- **Gevolg:** een seizoen waarvan de selectie nog niet is gelezen, krijgt bij de import van de wedstrijden al de doelpuntenmakers met een pagina als spelers.
  De kaart Selectie toont ze pas als het seizoen een rij in `squad_completeness` heeft, en de zin op die kaart volgt de beste bron.
- **Alternatieven:** de redactie voegt hem toe in het beheer (#1020, blijft voor spelers die geen pagina noemt).
  De selectie op Wikipedia aanvullen (een tabel met 27 kolommen die sinds ronde 4 stilstaat).
  Een toelichting op de kaart (meer tekst zonder dat de bezoeker er iets aan heeft).
  De naam van het doelpunt als naam van de speler (vaak alleen een achternaam, en dan staat er een halve naam op de kaart).
  De speler maken vóór het oordeel over een wijziging (de eerste versie van deze wijziging; een link in een verdachte wijziging maakte dan al een speler, en de reviewer wees daarop).
