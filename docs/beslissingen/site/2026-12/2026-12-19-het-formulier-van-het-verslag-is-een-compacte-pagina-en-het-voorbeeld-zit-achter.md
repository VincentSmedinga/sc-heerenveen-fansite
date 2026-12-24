# Het formulier van het verslag is één compacte pagina, en het voorbeeld zit achter een schakelaar

- **Datum:** 19 december 2026
- **Besluit:** het formulier van het verslag, ook op het plakscherm, is één pagina over de volle breedte (#2218).
  Het voorbeeld staat er niet naast: met de schakelaar Formulier en Voorbeeld, die op elke breedte onder de titel staat, zie je het een of het ander.
- **Waarom:** niets is verstopt en de doelpunten, wissels en kaarten van een wedstrijd blijven bij elkaar, terwijl de pagina veel korter wordt.
- **Alternatieven:** tabbladen per onderdeel (nog korter, maar je ziet nooit alles); tabbladen per club (splitst de gebeurtenissen van een wedstrijd); het voorbeeld ernaast houden (te weinig breedte voor regels).
- **Keuzes bij het bouwen** (20 december 2026):
  - **De volgorde:** eerst per onderdeel, dan per club, met onze club links.
    De doelpunten van de twee clubs staan onder elkaar over de volle breedte, omdat een rij van een doelpunt veel velden heeft.
    De lijst met fouten volgt dezelfde volgorde (`cardOrder`), en de formatie komt voor de spelers van die kant.
  - **De balk:** een `JumpBar` met een link per onderdeel en het aantal fouten erin.
  - **Uitleg:** een vaste uitleg staat per kaart onder "Uitleg", met de naam van het veld ervoor waar dat nodig is.
    Het veld houdt zijn `aria-describedby`, zodat een schermlezer de tekst ook dichtgeklapt voorleest.
    Zichtbaar blijven de waarschuwingen, de fouten, de meldingen na een knop, de volgorde van de opstelling en bij de tegenstander hoe je een naam kiest.
    De knop heet voor een schermlezer "Uitleg bij" en de kop van de kaart, zodat elke knop een eigen naam heeft.
  - **De koppen van de kaarten** noemen de club zonder "van", zoals "Wissels sc Heerenveen"; de namen van de tabellen houden "van".
  - **Een fout kiezen** terwijl het voorbeeld openstaat, toont eerst het formulier.
  - **Zonder JavaScript** is er geen schakelaar en geen voorbeeld; de balk, "Uitleg", opslaan en de knoppen werken.
- **Later:** zie _Het voorbeeld kan in een eigen venster, dat de waarden van het formulier in de browser krijgt_ (19 december 2026): wie beide tegelijk wil zien, opent het voorbeeld in een eigen venster.
- **Later:** zie _De velden in het verslagformulier hebben korte namen_.
