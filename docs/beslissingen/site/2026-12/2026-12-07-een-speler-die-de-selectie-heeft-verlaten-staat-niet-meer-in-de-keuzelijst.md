# Een speler die de selectie heeft verlaten, staat niet meer in de keuzelijst Speler van het verslag

- **Datum:** 7 december 2026
- **Besluit:** de keuzelijst Speler van het verslag biedt geen speler aan die uit de selectie is (`in_squad` uit), in geen enkele wedstrijd (#1997).
  Een rij die hem al heeft, houdt hem, en voor een oudere wedstrijd typ je zijn naam bij Andere speler, die bij opslaan aan zijn bestaande rij in `players` koppelt.
  - **De keuzelijst:** `squadChoicesForRow` laat een speler met `in_squad` uit weg, behalve uit de rij die hem nu heeft.
    `readSquad` leest de hele selectie van het seizoen, ook wie vertrok, zodat een opgeslagen verslag hem als gekozen speler toont en opslaan een getypte naam en een geplakte opstelling aan zijn rij koppelt.
  - **De vorige opstelling overnemen:** een speler die sindsdien de selectie verliet, komt niet terug.
    `findPreviousLineUp` laat zijn rij leeg, met dezelfde rol, zonder speler en zonder rugnummer, zodat de redacteur kiest wie zijn plaats nam.
  - **Wat niet verandert:** de lijsten bij wissels, doelpunten, kaarten en strafschoppen nemen de spelers uit de opstelling en de bank, en het plakken vindt een speler die vertrok nog op naam.
  - **De hint** boven de opstelling zegt dat een speler die de selectie heeft verlaten onder Andere speler staat, met zijn naam.
- **Waarom:** de lijst is voor de wedstrijden van nu, en `left_squad_at` zegt niet wanneer een speler vertrok, alleen wanneer we het merkten.
- **Alternatieven:** aanbieden in wedstrijden vóór `left_squad_at` (dan staat hij er nog weken na zijn vertrek in); aanbieden tot zijn laatste wedstrijd in een verslag (een regel die niemand ziet en die bij een speler zonder verslag niets zegt).
