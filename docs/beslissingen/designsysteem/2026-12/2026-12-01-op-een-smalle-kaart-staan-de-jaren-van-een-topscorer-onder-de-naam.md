# Op een smalle kaart staan de jaren van een topscorer onder de naam

- **Datum:** 1 december 2026
- **Besluit:** in `TopScorersTable` met `showYears` vervalt op een plek smaller dan 26rem de kolom Jaren, en staan de jaren onder de naam (#1850).
  Op een bredere plek blijft Jaren een kolom.
- **Waarom:** de naam krijgt zo de ruimte van een hele kolom, en de jaren blijven zichtbaar.
- **Alternatieven:** de jaren achter "Toon meer" (dan zie je ze op een telefoon niet meteen).
- **Keuzes bij het bouwen:**
  - De grens is die waarop de balken van deze tabel al verdwijnen.
    De balken komen niet terug, zodat de naam de ruimte houdt.
  - De jaren staan twee keer in de HTML: in de rijkop en in de kolom.
    Wat niet te zien is, heeft `display: none`.
    Een schermlezer hoort de jaren daardoor één keer, bij de goede speler.
