# De kaart Selectie toont de spelers uit de verslagen alleen als ze de beste bron zijn

- **Datum:** 9 november 2026
- **Besluit:** de kaart Selectie toont een speler met de bron `verslag` alleen als `verslag` de beste bron van het seizoen is in `squad_completeness` (`cardPlayers` in `src/season-squad.ts`, #935).
  "Alle spelers" toont iedereen uit de verslagen, wat de bron van het seizoen ook is.
  - Bij `verslag` zegt de zin onder de kop waar de lijst vandaan komt, zonder percentage:
    "We kennen 25 spelers van dit seizoen, uit de verslagen. Wie niet speelde, ontbreekt waarschijnlijk."
    Er komt geen bronvermelding bij, want de gegevens zijn van onszelf.
  - Zonder rugnummers en posities is de kaart één lijst met alleen namen, zonder koppen.
  - Een seizoen zonder rij blijft "onbekend" zonder lijst.
- **Waarom:** een seizoen met verslagen mag geen leeg vak hebben, maar een lijst uit de zwakste bron mag niet naast een echte selectie staan: een gemengde lijst zegt niet meer waar de spelers vandaan komen.
- **Alternatieven:** spelers uit verslagen onder een echte selectie bijvoegen; spelers groeperen naar wat de verslagen zeggen, zoals doelmannen uit de opstelling (gokwerk).
- **Later:** zie _De kaart zegt dat de redactie het zegt_ (26 november 2026): bij een selectie die volgens de redactie compleet is, toont de kaart alle spelers.
- **Later:** sinds 1 december 2026 noemt de zin van een afgelopen seizoen dat seizoen: "We kennen 25 spelers van 2007/08, uit de verslagen." (#1835); zie _Elke tekst van een afgelopen seizoen noemt dat seizoen_ in `site/`.
- **Later:** zie _Herkomst door de jaren en Leeftijd van de selectie tellen de selectie zoals Spelers die toont_ (5 december 2026): de twee kaarten op Historie van Spelers volgen dezelfde regel, met één functie (`shownPlayers`).
  Deze regel blijft gelden.
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de twee kaarten staan op Selecties.
- **Later:** zie _Selecties zet Nederlandse en buitenlandse spelers niet tegenover elkaar_ in `redactie/`.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
- **Later:** vervangen door _De kaart Selectie toont iedereen die dat seizoen speelde_ (1 januari 2027): de kaart toont ook de spelers uit de wedstrijdgegevens naast een betere bron.
