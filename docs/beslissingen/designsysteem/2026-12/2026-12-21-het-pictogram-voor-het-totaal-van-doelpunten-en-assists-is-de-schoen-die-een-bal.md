# Het pictogram voor het totaal van doelpunten en assists is de schoen die een bal wegschopt

- **Datum:** 21 december 2026
- **Besluit:** `MatchIcon` heeft het pictogram `goalInvolvement` en `tableColumns` de kolom `goalInvolvement` met het woord `totaal` (#2289).
  - **De tekening:** de schoen van de assists op volle grootte, met een kleine bal rechtsboven boven de neus van de schoen.
    Een uitgesneden ring scheidt de bal van de schoen, zoals bij de pictogrammen met een badge.
    De bal heeft geen naden, alleen zijn rand en zijn vijfhoek, zodat hij op 16 pixels leesbaar blijft.
  - **Kleuren:** dezelfde klassen en tokens als `assists` en `goal`, ook in donker en bij geforceerde kleuren.
  - **Woorden:** het pictogram is versiering, en de kop zegt "totaal".
    Staat het ergens zonder kop, dan heet het "Doelpunten en assists samen".
- **Waarom:** de schoen houdt zijn eigen tekening, dus de kolom Assists en het totaal horen zichtbaar bij elkaar, en een schop die een doelpunt wordt vertelt wat het totaal is.
  Het volgt het patroon van de pictogrammen met een overlay.
- **Alternatieven:** bal en schoen naast elkaar (beide klein, druk op 16 pixels); de hele bal met een schoen in de hoek (op 16 pixels bijna de gewone bal van Doelpunten); een plusteken of een sigma (niet uit de familie van bal en schoen).
