# Een kolom van de tabel met alle spelers ontbreekt als haar kaart er niet zou zijn

- **Datum:** 21 december 2026
- **Besluit:** `seasonFigureTable` in `apps/site/src/player-season-figures.ts` geeft per speler vijftien cijfers en zegt per kolom of ze er in dit seizoen is (#2308).
  - Totaal volgt de regels van de kaart Betrokken bij doelpunten (`hasGoalInvolvement`), gerekend over het hele seizoen en niet over de gekozen competitie.
    Heeft het seizoen die kaart niet, dan ontbreekt de hele kolom, met de reden "de assists zijn niet compleet".
  - Minuten per doelpunt volgt de kaart Minuten per doelpunt: minstens 3 doelpunten (`minutesPerGoalMinGoals`), afgerond op hele minuten, en alleen als de verslagen minstens de helft van de gespeelde wedstrijden van de keuze dekken (`reportsCoverSeason`).
    Anders ontbreekt de hele kolom, met de reden "de verslagen dekken minder dan de helft van de wedstrijden".
    Heeft een speler minder doelpunten, dan is het cijfer voor hem "niet bekend".
  - "Nul" is er alleen voor een speler met `personLine = doelman`; voor een veldspeler staat er "geen keeper".
  - De andere cijfers volgen de gekozen competitie en worden geteld zoals de kaarten ze tellen.
    De berekening van minuten per doelpunt staat op één plek (`minutesPerGoalOf`), voor de kaart en de tabel.
- **Waarom:** dezelfde cijfers mogen op de tabel en op de kaart niet anders zijn.
  De berekening zegt alleen dát een kolom ontbreekt en waarom; de pagina bepaalt hoe ze dat laat zien.
- **Alternatieven:** de kolom altijd tonen en vol streepjes laten staan, zonder reden.
  Of een kolom "doelman" in plaats van "geen keeper" bij Nul; de keeperskaart blijft ook bestaan.
- **Later:** zie _De kolom heet "de nul"_ (23 december 2026, #2493): de kolom heet nu "de nul".
