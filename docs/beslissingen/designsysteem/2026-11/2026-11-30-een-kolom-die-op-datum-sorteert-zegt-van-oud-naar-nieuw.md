# Een kolom die op datum sorteert zegt "van oud naar nieuw"

- **Datum:** 30 november 2026
- **Besluit:** een kolom van `DataTable` zegt met `date: true` dat ze op een datum sorteert (#1762).
  De regel voor de schermlezer zegt dan "van oud naar nieuw" of "van nieuw naar oud", en de eerste klik zet de oudste bovenaan.
  De datum zelf geeft de pagina mee, als `sortValue` van de cel of als `sortHeader` van de eerste kolom.
  De kolom Hoofdtrainer sorteert zo op de eerste dag van de periode, niet op de naam.
  Ook een sorteerbare kolom met seizoenen zegt het zo.
- **Waarom:** "van A tot Z" klopt niet voor een datum, en de component kan aan de waarde niet zien of die een datum is.
- **Alternatieven:** de datum herkennen aan de vorm van de waarde (gokken, en de eerste kolom toont vaak iets anders dan waarop ze sorteert); de woorden per kolom meegeven (elke pagina schrijft ze dan opnieuw).
