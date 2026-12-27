# Onder een naam begint een wedstrijd met de clubs

- **Datum:** 30 november 2026
- **Besluit:** `Match` krijgt de eigenschap `detailsBelow`, die de regel met de competitie, de ronde en de dag onder de clubs zet (#1764).
  Op de kaart Uitersten staat daardoor eerst de naam, dan de wedstrijd en dan wat het was en wanneer.
  Bij een doelpunt staan de minuut en de speler als kleine regel direct onder de clubs, via `extra`.
  Zonder de eigenschap verandert `Match` niet.
- **Waarom:** onder een naam als "Grootste overwinning" is de wedstrijd het antwoord, en de competitie, de ronde en de dag zijn minder belangrijk.
  De minuut en de speler zijn ook bijzaak, en horen niet in de kleur en de maat van gewone tekst.
- **Alternatieven:** de minuut en de speler in gewone tekst boven de wedstrijd (trekt meer aandacht dan de wedstrijd); elke `Match` met de clubs bovenaan (lijsten van wedstrijden lezen van boven naar beneden op dag en ronde).
- **Later:** zie _Records van wedstrijden tonen de korte wedstrijdregel_ (27 december 2026): de kaarten van de records tonen geen `Match` meer; `detailsBelow` blijft bestaan.
- **Later:** zie _De eigenschap `detailsBelow` van `Match` gaat weg_ (27 december 2026, #2794).
