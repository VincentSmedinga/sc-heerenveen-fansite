# De kop van een kolom van DataTable kan een marker hebben, en zo'n tabel houdt zijn kopjes heel

- **Datum:** 2 december 2026
- **Besluit:** een kolom van `DataTable` kan een `marker` hebben (`DataTableColumn.marker`), zoals een rij die al had.
  - **Wat het doet:** de marker staat voor de woorden van de kop, bijvoorbeeld het vierkantje van `BarChart.Swatch`, zodat de kolommen van de tabel dezelfde sleutel hebben als de staven van de grafiek ernaast (#1823).
  - **Voor een schermlezer:** de marker is een versiering en verborgen voor een schermlezer, dus de kop blijft de `name` zeggen.
  - **De kopjes blijven heel:** een tabel met een marker in een kop krijgt de klasse `hf-data-table-keyed`.
    Zijn eerste kolom breekt dan alleen tussen woorden, zoals een naam, en een tabel die niet past schuift in zijn eigen vlak.
    In het plaatje van een kaart en bij kolommen achter "Toon meer" breekt hij nog steeds overal, zoals elke tabel.
- **Waarom:** het issue vroeg dezelfde vierkantjes in de kopjes Gemaakt en Gekregen als in de legenda, en dat is de kleinste wijziging: de rij had al een `marker`, en de kop gebruikt dezelfde naam.
  Zonder de klasse brak "Doelpunten" op een kaart van 288 pixels in stukjes van drie letters, omdat de kopjes met hun vierkantje samen 309 pixels vragen.
  Een sleutel van een grafiek die in letters uiteenvalt, leest slechter dan een tabel die een klein stuk schuift.
- **Nadeel:** op 320 pixels schuift de tabel van Doelpunten in een wedstrijd een klein stuk.
  Een kleiner vierkantje scheelt ongeveer 8 pixels en lost dat niet op.
- **Alternatieven:** het vierkantje in de naam van de kolom zetten (een schermlezer leest het dan voor); een tabel zonder vierkantjes, met alleen de legenda erboven; de kolomkopjes laten afbreken, zoals elke tabel.
- **Later:** sinds 7 december 2026 heten de kopjes Voor en Tegen (#1998); de marker blijft.
