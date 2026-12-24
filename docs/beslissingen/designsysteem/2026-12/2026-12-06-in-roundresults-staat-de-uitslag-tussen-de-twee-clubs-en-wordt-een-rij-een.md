# In `RoundResults` staat de uitslag tussen de twee clubs, en wordt een rij een doorlopende regel op een smalle kaart

- **Datum:** 6 december 2026
- **Besluit:** een rij van `RoundResults` heeft de thuisclub rechts uitgelijnd, de vette uitslag in het midden en de uitclub links uitgelijnd (#786).
  Is de kaart van binnen smaller dan 15em, gemeten met een container query op de lijst, dan wordt de rij één doorlopende regel en blijft alleen de uitslag bij elkaar.
  Er zijn geen regels met de dag en geen kleuren voor de uitslag.
  De kaart zet zelf geen `hyphens`: een naam breekt tussen woorden af, en binnen een woord alleen als laatste uitweg.
- **Waarom:** de uitslag in het midden leest als de kop van een wedstrijd, en de projecteigenaar koos die vorm.
  Een doorlopende regel past bij elke breedte en bij tekst op 200%.
  De grens van 15em is de breedte waarbij de langste woorden in een clubnaam nog naast de uitslag passen: twee kolommen van 5,5em, de uitslag en twee tussenruimtes.
  De volgorde gaat al op de dag, en de kleuren voor winst en verlies horen bij onze eigen wedstrijden.
- **Alternatieven:** één regel met de clubs links en de uitslag rechts, zoals een rij van Op deze dag (het kleinst); twee regels per wedstrijd met de doelpunten van elke club, zoals een scorebord (twee keer zo hoog); op een smalle kaart de drie delen onder elkaar in het midden; een regel met de dag boven elke dag (drie regels meer).
- **Later:** sinds 6 december 2026 zet de kaart wel `hyphens: manual` op een rij: een clubnaam krijgt nooit een koppelteken; zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).
