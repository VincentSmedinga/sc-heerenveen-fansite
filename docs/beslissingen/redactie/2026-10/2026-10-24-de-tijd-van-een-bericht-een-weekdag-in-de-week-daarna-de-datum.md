# De tijd van een bericht: een weekdag in de week, daarna de datum

- **Datum:** 24 oktober 2026
- **Besluit:** van een bericht van vandaag en de zes dagen ervoor staan de korte dag en de tijd ("wo 14:05"); van een ouder bericht de datum en de tijd ("14 okt 14:05").
- **Waarom:** een weekdag is alleen duidelijk binnen zeven dagen; bij veertien dagen kan "wo" twee verschillende woensdagen zijn.
  De datum voor wat ouder is, houdt de regel van de discussies in de zijbalk aan (daar staat "16 okt" na een week).
  Dag en tijd blijven kloppen in een pagina uit de cache.
- **Alternatieven:** op elke regel de datum en de tijd; dat is altijd duidelijk, maar langer, en de weekdag helpt bij recent nieuws.
  Of de weekdag voor alles; dat is dubbelzinnig vanaf de achtste dag.
- **Hoe:** `news.ts` kent twee vensters: `windowStart` voor de twee weken van de homepage en `weekdayStart` voor de zeven dagen met een weekdag.
  De tijd van een discussie gebruikt `weekdayStart`, dus die regel verandert niet.
- **Later:** van een bericht van meer dan zeven dagen staan de korte dag en de datum, zonder tijd: "wo 21 okt" (29 oktober 2026).
  De weekdag staat dan wel bij de datum, dus de reden dat "wo" twee woensdagen kan zijn, geldt niet meer.
  Zie _Een publicatiedatum van meer dan een week oud is de korte dag en de datum, zonder tijd_.
