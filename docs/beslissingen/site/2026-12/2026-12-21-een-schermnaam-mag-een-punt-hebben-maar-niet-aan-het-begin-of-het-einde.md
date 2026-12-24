# Een schermnaam mag een punt hebben, maar niet aan het begin of het einde

- **Datum:** 21 december 2026
- **Besluit:** een schermnaam mag een punt hebben, zoals "Wietske.F", maar niet aan het begin of aan het einde (`dot-edge` in `screen-name.ts`).
  De genormaliseerde vorm laat de punt weg, zoals een spatie, `-` en `_`, zodat "Wietske.F" en "WietskeF" één naam zijn.
  Een punt midden in een naam mag, ook twee achter elkaar.
  De fout bij het veld zegt dat een punt niet aan het begin of aan het eind staat.
- **Waarom:** veel fans schrijven hun naam met een punt, en een punt aan de rand ziet er in een ranglijst uit als een tikfout.
  Dat de punt wegvalt in de genormaliseerde vorm, houdt de namen uniek en laat "Ad.min" de lijst van geweigerde namen niet omzeilen.
- **Alternatieven:** de punt overal toestaan (een naam als "..." heeft dan geen letter); de punt wel in de genormaliseerde vorm houden (dan zijn "Wietske.F" en "WietskeF" twee namen die er in een lijst hetzelfde uitzien).
