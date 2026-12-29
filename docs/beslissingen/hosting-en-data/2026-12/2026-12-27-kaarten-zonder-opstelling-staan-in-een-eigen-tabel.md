# Kaarten zonder opstelling staan in een eigen tabel

- **Datum:** 27 december 2026
- **Besluit:** een kaart van een wedstrijd zonder verslag staat in `match_unreported_cards` (#2729).
  Een rij heeft de wedstrijd, de kant, de naam zoals de pagina hem schrijft, de persoon als we die kennen, de soort, de minuut en de blessuretijd.
  Minuut en blessuretijd mogen leeg zijn, ook bij rood: deze kaarten tellen niet mee voor speelminuten.
  Heeft een wedstrijd een verslag met onze elf basisspelers, dan tellen alleen de kaarten van het verslag.
- **Waarom:** we verzinnen zo geen opstelling, en de bestaande regels voor verslagen blijven heel.
- **Alternatieven:**
  - een verslag met alleen kaarten: het toont spelers die niet zo op de bank zaten, telt niet in de cijfers en zit een latere import van opstellingen in de weg;
  - `appearance_id` in `match_cards` optioneel maken: de database controleert die rijen dan niet meer, en elke lezer van kaarten slaat ze over tot hij is herschreven;
  - niet importeren.
- **Later:** `match_unreported_cards` heet sinds #2919 `match_unrecorded_cards`; zie _De tabellen van de wedstrijdgegevens krijgen in één keer hun nieuwe naam_ (29 december 2026).
