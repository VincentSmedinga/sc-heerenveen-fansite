# Een kolom van een tabel met cijfers kan onder de naam komen te staan

- **Datum:** 13 december 2026
- **Besluit:** een kolom van `DataTable` met cijfers kan als `{ fold: true, name }` worden gegeven (#2075).
  Zo'n kolom heeft een korte tekst, zoals jaren.
  - Waar de tabel minder dan 27,5rem breed is, verdwijnen de kop en de cellen, en staat de tekst onder de rijkop in kleine grijze tekst.
    Daar kun je niet op de kolom sorteren.
  - Waar de tabel ruimte heeft, is het een kolom die links begint en niet afbreekt.
  - Een tabel zonder zo'n kolom verandert niet.
- **Waarom:** de grens van 44rem voor een tabel met tekst is te hoog: in de bredere hoofdkolom van een pagina is de tabel hoogstens ongeveer 43rem.
  Met 27,5rem is de kolom er ook op het smalste scherm met twee kolommen, met een schuifbalk van het venster.
  Bij een smallere tabel schuift hij met vijf kolommen cijfers opzij.
- **Alternatieven:** de grens van 26rem, die de kolom Jaren van de topscorers gebruikt (dan schuift de tabel tussen 26 en 27,5rem in haar vlak); de grens van 44rem; de kolom Jaren in een eigen tabel in de site.
