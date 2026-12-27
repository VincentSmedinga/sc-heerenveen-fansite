# Records van spelers heeft vier groepen kaarten

- **Datum:** 27 december 2026
- **Besluit:** `/spelers/records` verdeelt de kaarten over vier gebieden van `Page.Main`: de eerste kaart van elke kolom naast elkaar, en daaronder de rest van elke kolom als één stapel.
- **Waarom:** zo is de volgorde in de broncode die van een telefoon, en stapelen de kaarten in elke kolom op hun eigen hoogte.
  Een gebied met meer dan één kaart is een sectie met de namen van de kaarten, een gebied met één kaart niet.
  Anders heeft een schermlezer twee gebieden met dezelfde naam in elkaar, en dat keurt axe af (`landmark-unique`).
- **Nadeel:** de tweede rij begint in beide kolommen op dezelfde hoogte, dus onder de kortste eerste kaart blijft ruimte over.
- **Alternatieven:** een eigen gebied voor elke kaart (rijen met gaten); `Page.Columns` (twee even brede kolommen); een nieuwe breedte voor `Page.Columns` in het designsysteem.
