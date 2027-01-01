# De regel onder de naam is plaats, jaar en leeftijd, en de kerngetallen beginnen met seizoenen en wedstrijden

- **Datum:** 11 november 2026
- **Besluit:** de regel onder de naam van een speler toont "Herten, 2003 · 22 jaar" (#1099).
  Zonder plaats staat er "2003 · 22 jaar", zonder jaar alleen de plaats, en zonder beide valt dit deel weg.
  - **De leeftijd** rekent `ageOf` in `apps/site/src/player-page.ts` uit de volledige geboortedatum, op de dag van nu in Nederland.
    Kennen we alleen het jaar of de maand (`birth_date_precision` is niet `day`), dan valt de leeftijd weg.
    De volledige datum blijft in die module en staat nergens op de pagina.
  - **Alleen een speler in de selectie van dit seizoen** krijgt een leeftijd.
    We hebben geen datum van overlijden: het schema en de import van Wikidata (`P570`) kennen er geen, en een leeftijd bij een overleden speler is erger dan geen leeftijd.
    `playerPageOf` vraagt daarom alleen een leeftijd voor een speler met een rij in het seizoen van nu (`seasonOf`); een oud-speler houdt zijn plaats en jaar: "Herten, 2003".
    De projecteigenaar besloot dit op 11 november 2026; een eigen issue onderzoekt de datum van overlijden.
  - **De volgorde van de kerngetallen:** aanvaller, middenvelder en speler zonder linie: seizoenen, wedstrijden, doelpunten, assists; verdediger: seizoenen, wedstrijden, keer de nul met hem in de basis, doelpunten; doelman: seizoenen, wedstrijden, keer de nul, tegendoelpunten per wedstrijd.
  - **De tabel Per seizoen** heeft tussen twee periodes een rij met een verticaal beletselteken, die een schermlezer leest als "niet bij sc Heerenveen".
    De rij Totaal en de volgorde veranderen niet.
- **Waarom:** de regel was lang, en een supporter wil weten hoe oud een speler is, niet de datum.
  Seizoenen en wedstrijden zeggen bij elke linie het eerst wat een speler voor de club deed.
  Een onderbreking laat zien dat een speler tussendoor weg was.
- **Alternatieven:** de leeftijd uit het jaar rekenen (kan een jaar fout zijn); de leeftijd weglaten (de projecteigenaar wil hem); een speler ouder dan honderd jaar als overleden zien (een gok); nu een datum van overlijden toevoegen aan het schema en de import (te groot voor dit issue).
- **Later:** vervangt "geboren in 1974 in Emmen" uit "De pagina toont het geboortejaar en de geboorteplaats, niet de geboortedatum" en de volgorde per linie en de regel met het geboortejaar uit "De pagina van een speler begint met een link terug naar Spelers en met zijn kerngetallen".
- **Later:** zie _De regel onder de naam van een overleden speler toont de jaren, zonder leeftijd_ (11 november 2026, #1147): we hebben nu wel een datum van overlijden, en een leeftijd staat er alleen in het lopende seizoen of na een lezing van Wikidata van de laatste 60 dagen.
- **Later:** zie _De kerngetallen van een speler zijn klein, met één regel eronder_ (23 december 2026): de volgorde per linie blijft, de regel onder elk getal is vervallen.
- **Later:** sinds 1 januari 2027 heeft alleen een speler in de selectie van nu een leeftijd, ook niet meer na een lezing van Wikidata; zie _Alleen een speler in de selectie van nu heeft een leeftijd onder zijn naam_ (#3037).
