# Een keuze uit twee waarden is een groep keuzerondjes, een keuze uit meer is een `Select`

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem heeft `RadioGroup`: een `fieldset` met een `legend` en twee of drie keuzerondjes naast elkaar.
  - De legenda, de hulptekst en de fout horen bij elkaar zoals bij een `Field`.
    De `id` is die van het eerste keuzerondje, zodat een link in de foutenlijst erheen gaat.
  - Het werkt zonder JavaScript en met het toetsenbord: de pijltjes lopen langs de rondjes.
  - Een keuze uit drie of meer waarden, zoals de status of de soort van een doelpunt, blijft een `Select`.
  - De wedstrijdschermen gebruiken het voor het team van een doelpunt en voor de verlenging.
- **Waarom:** bij twee waarden zie je allebei in één blik, en kiezen kost één tik in plaats van twee.
  Een keuzerondje is wat een schermlezer en de browser voor "één van twee" kennen.
  Het besluit over de schakelaar voor licht en donker (_Licht of donker: twee knoppen, drie toestanden, en een keuze gelijk aan het systeem wordt vergeten_) wees keuzerondjes af, omdat die keuze meteen werkt en geen veld van een formulier is.
  Dit is een veld dat het formulier verstuurt.
- **Nadeel:** de groep neemt meer ruimte dan een `Select`, en past niet bij lange keuzes.
  De fieldset heeft geen `aria-invalid`; de fout staat in tekst en hoort erbij met `aria-describedby`.
- **Alternatieven:** een `Select` voor twee waarden, zoals het was; die verbergt de andere waarde achter een tik.
  `SegmentedControl`; die is voor een keuze die meteen werkt, met JavaScript.
