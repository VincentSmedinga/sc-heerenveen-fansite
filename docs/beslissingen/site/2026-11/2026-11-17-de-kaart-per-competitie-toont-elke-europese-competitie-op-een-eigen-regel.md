# De kaart Per competitie toont elke Europese competitie op een eigen regel

- **Datum:** 17 november 2026
- **Besluit:** de kaart Per competitie op Wedstrijden · Cijfers (alle seizoenen) toont elke Europese competitie met een gespeelde wedstrijd op een eigen regel, ook als dat er maar vier zijn, en geen totaalregel Europa.
  De regels heten Champions League, Europacup II, UEFA Cup, Europa League en Intertoto Cup, in die volgorde, na KNVB Beker en voor Johan Cruijff Schaal.
- **Besluit:** het filter Competitie in Zoeken in wedstrijden splitst Europa ook: de zes keuzes zijn er tien, met de waarden `champions-league`, `europacup-ii`, `uefa-cup`, `europa-league` en `intertoto-cup` (`competitionGroups`).
  Elke regel van de kaart linkt naar het filter met zijn competitie gekozen, en het aantal bij de link klopt met de regel.
- **Besluit:** de oude waarde `competitie=europa` in een adres geeft alle vijf de Europese competities (`europeValues` in `match-search.ts`), en een keuze van alle vijf schrijft `searchHref` weer als `competitie=europa`.
  De links die al naar Europa gaan (Europa per land, de koppen onder de keuze Europa op de pagina's met cijfers) vinden dezelfde wedstrijden en houden hun korte adres.
- **Besluit:** de schakelaar Alles, Eredivisie, Play-offs, Beker en Europa, de kaart Europa per land, de pagina's van spelers, tegenstanders en seizoenen en de regel Play-offs blijven zoals ze zijn.
- **Waarom:** Europa per land toont al het geheel van Europa, de kaart groeit maar met vier regels, en een regel Overig Europa verbergt wat een supporter zoekt.
  Zonder gesplitst filter zou een regel naar alle Europese wedstrijden linken en klopt het aantal bij de regel niet.
  Vijf keuzes in de schakelaar passen op een telefoon, een seizoen heeft hoogstens drie Europese competities, en de kaarten die de schakelaar volgt tellen Europa als geheel.
- **Alternatieven:** een totaalregel erbij; regels met weinig wedstrijden samenvoegen; op jaar of op aantal wedstrijden sorteren; UEFA Cup omschrijven als opvolger van de Europa League; alleen de kaart splitsen, met links naar heel Europa; negen keuzes in de schakelaar, wat op een telefoon te veel is en veel teksten ("in Europa") laat herschrijven.
