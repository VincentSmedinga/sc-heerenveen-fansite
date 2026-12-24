# Het overzicht van alle spelers staat in drie even brede kolommen, met de bron als laatste kaart

- **Datum:** 24 november 2026
- **Besluit:** `/spelers/overzicht` en `/spelers/overzicht/land` zetten hun kaarten in drie even brede kolommen, per rij van links naar rechts, met de kaart met de bron als laatste kaart in dezelfde `CardColumns` (#1627).
  - **Op naam:** de zijkolom en het gebied `side` vervallen; de kaarten hebben de hele breedte.
  - **Op land:** De grootste landen, Het noorden en Per werelddeel houden plaats, breedte en uiterlijk.
    De landkaarten en de bron staan daaronder over de volle breedte in drie kolommen.
    De volgorde in de code is De grootste landen, Het noorden, Per werelddeel, de landkaarten en de bron; op een telefoon staan de landkaarten dus nu na Het noorden en Per werelddeel.
  - **Smal:** drie kolommen vanaf 52 rem, twee vanaf 28 rem, één daaronder; de bron staat op elke breedte als laatste.
- **Waarom:** de pagina is lang, en drie kolommen laten meer in beeld.
  Per rij lezen houdt toetsenbord en schermlezer alfabetisch, en de bron aan het eind laat zien waar de gegevens vandaan komen.
- **Alternatieven:** de kolommen van boven naar beneden vullen; een eigen onderdeel voor deze pagina; de zijkolom houden met de bron erin.
- **Later:** dit vervangt de zijkolom met de bron van de overzichten, en op Op land de landkaarten in de hoofdkolom.
- **Later:** sinds 25 november 2026 staat Nederland op Op land in een eigen eerste kolom, eerst in de code, met de andere landen en de bron ernaast (zie _Nederland staat op Op land in een eigen eerste kolom_).
