# Opslaan in Beheer verandert het stadion alleen als de redacteur dat doet

- **Datum:** 20 december 2026
- **Besluit:** opslaan verandert de koppeling met een stadion alleen als de redacteur het stadion verandert (#2226).
  - **In Beheer:** `saveEntry` schrijft `stadium_id` alleen als de redacteur een ander stadion uit de lijst kiest, de tekst verandert zonder een keuze, of "Uit de tekst" kiest.
    Alleen dan leidt `linkMatchToStadium` het stadion af uit de tekst.
  - **Het formulier:** "Stadion uit de lijst" toont het gekoppelde stadion als de tekst, de dag en de thuisclub het niet geven (`hasStadiumBesideText`), ook als de import het uit de thuisvelden invulde.
    Een stadion dat de redacteur daar laat staan, blijft, ook als de tekst verandert.
  - **Overnemen, terugzetten en de import:** `linkMatchToStadium` haalt de koppeling niet weg als de tekst en thuis of uit niet veranderen.
    Wisselen thuis en uit, dan leidt de import het stadion opnieuw af, want het stadion van de andere club klopt dan niet.
  - **Verloren stadions:** die komen met de hand terug, door het stadion in Beheer uit de lijst te kiezen.
    Er komt geen migratie en geen script.
- **Waarom:** een veld dat je niet aanraakt, mag niet veranderen.
  De kopie van acceptatie van 20 december 2026 telt geen verlies.
- **Alternatieven:** het stadion na het opslaan opnieuw uit de thuisvelden afleiden (dat geeft niet altijd hetzelfde stadion); een migratie of script dat het stadion uit `before_match` terugzet (pas de moeite waard bij tientallen wedstrijden).
