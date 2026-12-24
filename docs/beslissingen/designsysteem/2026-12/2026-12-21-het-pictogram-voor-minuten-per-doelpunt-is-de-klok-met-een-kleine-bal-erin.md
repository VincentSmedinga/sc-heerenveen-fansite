# Het pictogram voor minuten per doelpunt is de klok met een kleine bal erin

- **Datum:** 21 december 2026
- **Besluit:** `MatchIcon` heeft het pictogram `minutesPerGoal` en `tableColumns` de kolom `minutesPerGoal` met het woord `minuten per doelpunt` (#2292).
  - **De tekening:** de klok van `minutes`, met kroon, wijzerplaat en één wijzer, en een kleine bal rechtsonder, door een uitgesneden ring van de klok gescheiden.
    De wijzer staat links en boven, uit de buurt van de bal.
    De bal heeft geen naden, alleen zijn rand en zijn vijfhoek, zodat hij op 16 pixels leesbaar blijft.
  - **Kleuren:** dezelfde klassen en tokens als `minutes` en `goal`, ook in donker en bij geforceerde kleuren.
  - **Woorden:** het pictogram is versiering, en de kop zegt "minuten per doelpunt".
    Staat het ergens zonder kop, dan heet het "Minuten per doelpunt".
- **Waarom:** het getal is een tijd, dus de klok is de hoofdvorm en de bal de kleine toevoeging.
  Het is gebouwd als `goalInvolvement`, dus de pictogrammen van Speeltijd horen zichtbaar bij elkaar.
- **Alternatieven:** de bal als hoofdvorm met een kleine klok (de bal lijkt dan op Doelpunten); een klok boven een streep boven een bal (op 16 pixels onleesbaar); een klok en een bal met een schuine streep (lijkt op een procentteken); `minutes` hergebruiken (`tableColumns` kent één pictogram per kolom).
