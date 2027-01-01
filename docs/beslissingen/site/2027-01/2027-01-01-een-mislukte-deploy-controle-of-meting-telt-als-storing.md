# Een mislukte deploy, controle of meting telt als storing

- **Datum:** 1 januari 2027
- **Besluit:** op Beheer telt ook wat GitHub en Lighthouse melden (#3065).
  - **Te doen** krijgt "Storing" voor elke mislukte deploy, en "Wacht op jou" voor een versie die wacht op regels voor Updates.
  - **De kaart Site** krijgt ook een regel voor mislukte controles op main en voor mislukte vaste controles van Lighthouse.
  - **Antwoordt GitHub niet,** dan blijft een mislukte deploy die we al wisten staan, en heet de rest "niet te bepalen".
  - **Achterlopen op main** is geen storing: een deploy duurt ongeveer een kwartier.
- **Waarom:** een mislukte deploy vraagt meteen actie.
  Over mislukte controles en metingen mailt GitHub al, dus die staan niet in Te doen.
- **Alternatieven:** ook controles en snelheid in Te doen, dat maakt de lijst langer dan het ontwerp.
