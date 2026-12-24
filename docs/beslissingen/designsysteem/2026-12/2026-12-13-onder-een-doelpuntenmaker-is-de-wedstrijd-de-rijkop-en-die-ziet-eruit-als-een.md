# Onder een doelpuntenmaker is de wedstrijd de rijkop, en die ziet eruit als een gewone cel

- **Datum:** 13 december 2026
- **Besluit:** in de wedstrijden onder een rij van `TopScorersTable` is de cel met de wedstrijd de rijkop (`th scope="row"`) (#2049).
  De datum en de minuten blijven `td`, en de kolommen en hun volgorde blijven zoals ze zijn.
  - **Geen verschil voor wie kijkt:** de rijkop is niet halfvet, lijnt uit en breekt af als de cellen ernaast.
    `top-scorers-table.css` neemt terug wat een `th` krijgt, en wat `data-table.css` aan de rijkoppen van een tabel met balk geeft.
- **Waarom:** wie met een schermlezer door de kolom Minuten gaat, hoort zo bij welke wedstrijd een minuut hoort.
  De wedstrijd zegt waar een regel over gaat, en die cel is op elke breedte te zien.
  De kleine tabel hoort rustig te blijven onder de namen.
- **Alternatieven:** de datum als rijkop, maar die kolom verdwijnt in een smal blok; een halfvette rijkop, zoals andere rijkoppen.
- **Later:** zie _De wedstrijden onder een rij kunnen de competitie noemen, en het bijschrift is te kiezen_ (13 december 2026, #2060): met een competitie heeft de tabel onder een rij geen kolom Datum, en zijn de kolomkoppen niet te zien.
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): deze beslissing vervalt, want er is geen kleine tabel en geen rijkop meer.
  Elk item begint met de wedstrijd, dus een schermlezer hoort nog steeds bij welke wedstrijd een minuut hoort.
