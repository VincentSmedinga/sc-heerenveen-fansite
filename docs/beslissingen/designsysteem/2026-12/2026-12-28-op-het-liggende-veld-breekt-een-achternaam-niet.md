# Op het liggende veld breekt een achternaam niet

- **Datum:** 28 december 2026
- **Besluit:** op het liggende veld van `MatchPitch`, ook op papier, blijft elk woord van een achternaam heel (#2794).
  - De achternaam staat in 12 pixels (0,75 em) en het vak van een naam is zo breed als zijn langste woord nodig heeft.
  - De keeper staat op 0,068 van de lengte van zijn doellijn en de rijen beslaan 0,377.
  - Elke helft houdt aan de middenlijn 3,5% ruimte.
  - Met vijf rijen zakt een speler al als de twee namen samen 16 letters of meer tellen.
  - Twee uitzonderingen: een woord van meer dan 15 letters breekt nog, en op een veld met vijf rijen breekt een naam zoals eerst.
    Onze langste achternaam telt 15 letters ("Constantinovici"), en geen wedstrijdverslag heeft een opstelling met vijf rijen.
- **Waarom:** "Vandenbussche" en "Schoenmakers" braken midden in het woord.
  Met hele woorden zijn de namen breder, en zonder de andere maten vielen ze over elkaar of buiten het veld.
  Gemeten in Chromium op de 225 wedstrijden van acceptatie met een lange naam in de basis, op vensters van 720 tot 1440 pixels en op A4.
  Vooraf braken er namen op elke breedte vanaf 900 pixels; daarna geen, en niets viel over elkaar of buiten het veld.
- **Nadeel:** een lange achternaam is op het liggende veld iets kleiner dan eerst.
- **Alternatieven:** afbreken met een koppelteken (een naam breekt dan nog steeds); het veld pas later laten liggen (de meeste schermen krijgen dan het staande veld); alleen de voorletter tonen (de voornaam staat er al niet).
