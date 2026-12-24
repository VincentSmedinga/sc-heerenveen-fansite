# Een wedstrijd met twee mogelijke tegenstanders bewaren we in een eigen tabel, niet in `matches`

- **Datum:** 14 december 2026
- **Besluit:** een wedstrijd van sc Heerenveen zonder score met twee mogelijke tegenstanders komt als aankondiging in `match_announcements` (#1980).
  Dat geldt op de pagina's van de competitie, de beker en de play-offs.
  De oude seizoenen uit andere bronnen zijn gespeeld en doen niet mee.
  Elke geslaagde lezing vervangt de aankondigingen van het seizoen.
  Een competitie en ronde die `matches` al heeft, krijgen er geen.
- **Waarom:** het komt zelden voor, en `matches.club_id` is in 27 bestanden buiten de tests nodig.
  Zonder club slaan ruim twintig koppelingen de wedstrijd stil over, en de stadions lezen "geen club" als ons eigen veld.
- **Alternatieven:** `club_id` leeg laten (alle 27 bestanden nalopen); een nepclub "X of Y" (die krijgt een eigen pagina en staat in de lijsten); twee kolommen voor de twee clubs (nog meer werk); niet tonen.
