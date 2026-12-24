# Een tabel met veel kolommen toont op een telefoon één groep tegelijk

- **Datum:** 21 december 2026
- **Besluit:** `DataTable` heeft de optie `groups`: elke groep heeft een naam en de namen van haar kolommen (#2306).
  - **De rij knoppen:** past de tabel niet in zijn blok, dan staat boven de tabel een `SegmentedControl` met de naam "Kolommen", een knop voor elke groep, met `aria-pressed`.
    De ruimte is die van het blok zelf (een container query, onder 56rem), niet die van het scherm, zoals bij `DataTable.More`.
    Rijnummer en eerste kolom staan er altijd, en een kolom die in geen groep staat ook.
  - **Welke groep:** de tabel opent op de groep met de kolom waarop hij gesorteerd is.
    Staat die kolom in een andere groep dan de getoonde, dan zegt een regel boven de tabel "Gesorteerd op assists, van hoog naar laag".
  - **De legenda:** die onder de tabel toont alleen de kolommen van de getoonde groep, uit de pictogrammen en woorden van de kolommen, en de `legend` van de pagina toont waar alle kolommen er zijn.
    Beide staan in één alinea, zodat de tabel er één beschrijving van heeft.
  - **De beleefde regel:** een groep kiezen meldt "Toont de kolommen van Doelpunten: doelpunten, assists, totaal en minuten per doelpunt." De focus blijft op de knop.
  - **Zonder JavaScript en op papier:** er is geen rij knoppen en geen kolom verborgen.
    De hele tabel staat er, in de beginvolgorde, en schuift zijwaarts in zijn eigen vlak.
  - **Niet bewaard:** de keuze staat niet in het adres en wordt niet onthouden.
  - **Fouten:** een groep met een kolom die niet bestaat of de eerste kolom, of een tabel die niet sorteert, geeft een fout bij het tekenen.
- **Waarom:** vijftien kolommen zijn te veel voor één "Toon meer", en de bezoeker wil weten welke cijfers bij elkaar horen.
- **Alternatieven:** een tweede trede "Toon meer" (de bezoeker kiest niet wat hij ziet); een kolomkiezer met aankruisvakjes (te veel handelingen op een telefoon); zijwaarts scrollen (de naam staat dan buiten beeld).
- **Later:** een aanvulling op _Een tabel die niet past verbergt een kolom en wordt niet krapper_, geen omkering: `DataTable.More` blijft voor tabellen met een paar kolommen te veel.
