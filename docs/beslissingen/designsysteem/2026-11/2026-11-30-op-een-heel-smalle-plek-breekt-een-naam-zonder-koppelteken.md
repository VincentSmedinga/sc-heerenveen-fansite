# Op een heel smalle plek breekt een naam zonder koppelteken

- **Datum:** 30 november 2026
- **Besluit:** heeft een speler op het veld 3,25 rem of minder voor zijn naam, zoals in een rij van zes, dan breekt een lange naam zonder koppelteken (`hyphens: manual`).
  De naam heeft daar geen ruimte opzij, en staat 2 pixels lager onder het rondje, vrij van de merken van de spelers ernaast.
  Met meer ruimte breekt hij met een koppelteken.
- **Waarom:** in WebKit, de browser van de iPhone, steekt een woord zonder plek voor een koppelteken in zo weinig ruimte uit, en valt het over de naam ernaast.
  Zonder automatische koppeltekens breekt het in elke browser binnen zijn ruimte.
  Zonder de ruimte opzij breken op 320 pixels 461 van de 3278 namen uit de metingen midden in een woord, in plaats van 500 (Chromium).
- **Nadeel:** daar breekt een naam soms vreemd af, met één letter op een regel.
- **Alternatieven:** overal automatische koppeltekens (namen vallen op een iPhone over elkaar); nergens koppeltekens (namen breken ook op een breder veld midden in een woord).
- **Later:** zie _Op het veld bepalen de namen hoeveel spelers naast elkaar staan_ (27 december 2026, #2765): rechtop krijgt een speler nu minstens de breedte van zijn naam.
  Deze regel geldt alleen nog op het liggende veld.
