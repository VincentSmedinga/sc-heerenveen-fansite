# Uitleg bij een rij is een voetnoot met een sterretje

- **Datum:** 30 november 2026
- **Besluit:** een lang achtervoegsel of een uitleg bij één rij wordt een sterretje met een voetnoot direct onder de legenda (#1766).
- **Waarom:** de tabel blijft smal en je ziet bij welke rij de uitleg hoort.
- **Alternatieven:** alleen een regel onder de legenda die met de naam begint (werkt niet bij een achtervoegsel); het achtervoegsel in de cel houden.
- **Keuzes bij het bouwen:**
  - Een rij of een cel van `DataTable` krijgt `footnote`.
    Het sterretje is verborgen voor een schermlezer, die de tekst bij de rij of de cel hoort.
    Dezelfde tekst is één voetnoot, en een tweede tekst krijgt twee sterretjes.
    Een tabel met tekst en de andere tabellen hebben het niet, want geen pagina vraagt het.
  - De voetnoten staan in dezelfde alinea als de legenda, elk op een eigen regel, dus een schermlezer hoort ze ook als beschrijving van de tabel.
  - Staat de rij met een voetnoot achter de knop "Toon alle seizoenen", dan staat de voetnoot er al: de rij hoort bij de tabel.
- **Later:** sinds 30 november 2026 heeft ook een cel van een tabel met tekst een `footnote`, voor Clubtopscorer per seizoen (#1800).
  Een rij van zo'n tabel heeft het niet, want geen pagina vraagt het.
- **Later:** zie _De uitleg van tekens staat in één blok onder de gegevens_: tussen de legenda en de voetnoten staat nu witruimte.
