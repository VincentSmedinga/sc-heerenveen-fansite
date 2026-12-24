# Een gedeelde achternaam met alleen een voetbalwoord maakt een kop niet `relevant`

- **Datum:** 13 december 2026
- **Besluit:** `apps/importer/src/relevance-terms.ts` heeft een korte lijst met gedeelde achternamen, `sharedSurnames` (#2042).
  Dat zijn achternamen uit `clubSurnames` die ook een bekende ander in het voetbal draagt.
  Nu staat alleen `schreuder` erop.
  Zo'n achternaam met alleen een voetbalwoord maakt een kop `doubtful` in plaats van `relevant`.
  Met "Heerenveen" of "Hearrenfean", met een tweede achternaam van de club of met de volledige naam telt hij zoals eerst.
  De regel voor de tegenstander verandert niet.
- **Waarom:** op de kopie van acceptatie van 6 december 2026 hadden 20 koppen sinds 24 oktober één achternaam en een voetbalwoord, zonder "Heerenveen" en zonder volledige naam.
  17 gingen over een andere Schreuder en 3 over eigen spelers, en geen andere achternaam gaf een verkeerde kop.
  De lijst houdt de verkeerde koppen tegen en laat de andere achternamen met rust.
  Het filter blijft zuiver en kijkt niet in de database.
- **Nadeel:** een kop over onze eigen Schreuder met alleen de achternaam en een voetbalwoord is nu ook `doubtful`.
  Een moderator kan hem met #1007 alsnog op de site zetten.
- **Alternatieven:**
  - Een achternaam pas laten tellen als de speler dit seizoen heeft gespeeld.
    Dat houdt nu dezelfde koppen tegen, maar na één wedstrijd van Timo Schreuder komt het nieuws van NEC weer binnen.
    Vier spelers op de lijst hadden op 6 december nog niet gespeeld, ook spelers over wie wel nieuws is.
    Aan het begin van een seizoen staat iedereen op nul.
    Ook moet de importer dan de database lezen, of iemand houdt het per speler bij.
  - Een kop met één achternaam en een andere profclub `doubtful` laten.
    Dat houdt maar 13 van de 17 koppen tegen, en ook transfernieuws, zoals een andere club die een van onze spelers wil.
  - `schreuder` van de lijst met achternamen halen.
    Dan telt de naam ook niet meer met alleen "Heerenveen", of als tweede achternaam.
- **Later:** zie _In een kop over darts tellen de achternamen van de club niet_ (16 december 2026): `sharedSurnames` heeft ook `noppert`, de achternaam van een bekende in een andere sport.
