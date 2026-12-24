# Een sorteerbare tabel kan rijnummers hebben

- **Datum:** 21 december 2026
- **Besluit:** `DataTable` heeft de optie `rowNumbers`: een kolom vóór de rijkoppen met de nummers 1 tot en met n van boven naar beneden (#2306).
  - **De nummers blijven bij het scherm:** de rij die bovenaan staat, heeft altijd 1, ook na het sorteren.
    Rijen met gelijke waarden krijgen elk een eigen nummer, want het is geen plaats in een ranglijst.
  - **De kop:** `#`, met het woord "nummer" voor een schermlezer en de titel "Nummer".
    De kolom sorteert niet en heeft geen item in de legenda.
  - **Naast `position`:** de nieuwe optie vervangt de regel van `position` en `sortablePlaces` niet.
    Een tabel met beide geeft bij het tekenen een fout met de naam van de tabel.
  - **Zonder sorteren:** een tabel die niet sorteert, kan ze ook hebben; de nummers tellen dan de rijen, een gaprij niet meegeteld.
- **Waarom:** de bezoeker wil een lange lijst op elke kolom ordenen en toch weten hoeveel rijen hij al gezien heeft.
- **Alternatieven:** de plaatsen met de rijen laten meereizen (`sortablePlaces`: een "1" ziet er na het sorteren uit als de plaats van de eerste in de ranglijst, en die bestaat hier niet); geen nummers.
- **Later:** de regel in _`DataTable` kan de plaats van een rij in een ranglijst tonen_ dat een tabel die sorteert geen plaats toont, blijft staan voor `position`.
