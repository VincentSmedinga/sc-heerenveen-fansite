# Een sorteerbare tabel kan in een beginvolgorde staan

- **Datum:** 21 december 2026
- **Besluit:** `DataTable` heeft de optie `defaultSort`, een kolom (de `name`) en een richting, en een kolom kan `startLow` zeggen (#2306).
  - **De server tekent de volgorde:** de rijen staan in die volgorde, met `aria-sort` en de pijl op de kop, en de kolom is het kerngetal van de tabel.
    Het werkt dus zonder JavaScript.
    Gelijke waarden staan op de rijkop, zoals in elke tabel met getallen.
  - **De derde klik:** na de eerste klik op een andere kop en de tweede die omkeert, geeft de derde de beginvolgorde terug en niet "ongesorteerd".
    De beleefde regel zegt dan "De tabel staat weer in de beginvolgorde".
    Een klik op de kop van de beginkolom zelf keert haar om, en de volgende zet haar terug.
  - **De eerste richting:** die van nu, getallen met het grootste eerst, tenzij de kolom `startLow` heeft: zij begint met het kleinste, zoals de minuten per doelpunt.
  - **Fouten:** een `defaultSort` met een kolom die niet bestaat of niet sorteert, of op een tabel met `sortable={false}`, geeft een fout bij het tekenen.
- **Waarom:** een lange lijst heeft een betekenisvolle volgorde, zoals de meeste minuten.
  Een bezoeker die zijn sortering kwijt wil, wil terug naar die volgorde en niet naar een willekeurige.
- **Alternatieven:** de volgorde van `rows` als beginvolgorde met een pijl die de pagina erbij zet (de tabel kent die volgorde dan niet en kan er niet naar terug); de beginvolgorde alleen in de browser instellen (zonder JavaScript staat de tabel dan in een andere volgorde).
- **Later:** de regels in _Elke tabel van `DataTable` die een lijst is, sorteert standaard_ dat de tabel zonder pijl begint en dat de derde klik de volgorde van de pagina teruggeeft, gelden voor een tabel zonder `defaultSort`.
