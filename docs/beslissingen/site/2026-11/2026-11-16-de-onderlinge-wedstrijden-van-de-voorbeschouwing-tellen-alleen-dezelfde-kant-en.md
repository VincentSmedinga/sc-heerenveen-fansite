# De onderlinge wedstrijden van de Voorbeschouwing tellen alleen dezelfde kant, en een eigen doelpunt telt nooit voor onze schutters

- **Datum:** 16 november 2026
- **Besluit:** de onderlinge wedstrijden tellen alleen de wedstrijden op dezelfde kant: voor een uitwedstrijd alleen onze uitwedstrijden tegen de club ("in Groningen"), voor een thuiswedstrijd alleen thuiswedstrijden ("in Heerenveen").
  De cijfers, de laatste vijf, de laatste en de grootste zege en onze schutters volgen dezelfde regel (#1318 en #1319).
  Een doelpunt uit eigen doel telt voor de club die ervan profiteert (`ours` is die club) en staat op naam van een speler van de andere club, zoals `MatchGoal.ownGoal` in `Match` al doet.
  Onze schutters tellen een eigen doelpunt nooit mee: niet dat van een tegenstander, want dat is geen doelpunt van een speler van ons, en niet dat van een speler van ons, want dat telt voor de tegenstander.
  Dezelfde regel geldt voor elke koppeling van schutters van de tegenstander met onze spelers die later komt.
- **Waarom:** een stadion en een publiek horen bij één kant.
  Een eigen doelpunt in een uitwedstrijd tegen FC Groningen is opgeslagen als `ours = 0, own_goal = 1`, en is geen doelpunt van de club door een eigen speler.
  We kennen nog geen stadion per wedstrijd als eigen gegeven, dus "daar" betekent alle uitwedstrijden tegen die club, ook die in een ander stadion of onder een andere sponsornaam.
- **Alternatieven:** alle wedstrijden tegen de club, wat een uitwedstrijd en een thuiswedstrijd door elkaar telt; een eigen doelpunt meetellen voor de speler die hem maakte.
- **Later:** zie _De Voorbeschouwing toont de kleine kaart Onderling, met alle duels_ (29 december 2026): de kaart Onderling telt nu alle duels; Onze schutters tellen nog per kant.
