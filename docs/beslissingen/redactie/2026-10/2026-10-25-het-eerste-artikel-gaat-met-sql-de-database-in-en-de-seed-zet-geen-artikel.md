# Het eerste artikel gaat met SQL de database in, en de seed zet geen artikel

- **Datum:** 25 oktober 2026
- **Besluit:** de seed zet geen artikel op acceptatie.
  De eigenaar zet het eerste artikel met de opdrachten uit `docs/artikelen.md`, eerst op acceptatie en dan op productie.
  Voor de controles en voor de screenshots staat een verzonnen artikel in `apps/site/e2e/articles.ts`, dat `pnpm --filter site test-data` ook in je eigen database zet.
- **Waarom:** de seed draait op acceptatie bij elke start.
  Een voorbeeldartikel daar zou na het echte artikel nog steeds staan, of het echte artikel verdringen als het nieuwste.
  Een artikel is bovendien tekst van onszelf en geen testbron: er is niets om op te testen dat de eigenaar niet met dezelfde opdracht zet.
- **Alternatieven:** een verzonnen artikel in de seed, alleen op acceptatie (laat de functie meteen zien, maar het mengt zich met het echte artikel en de eigenaar moet het weghalen).
- **Later:** de opdracht in `docs/artikelen.md` zet nu ook `updated_by`, want die kolom is verplicht, en een artikel dat met SQL is gemaakt heeft geen versie; zie _Een artikel bewaart wie het veranderde en elke versie van de tekst_.
