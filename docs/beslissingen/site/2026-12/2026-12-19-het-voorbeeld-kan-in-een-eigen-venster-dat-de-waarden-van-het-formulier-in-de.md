# Het voorbeeld kan in een eigen venster, dat de waarden van het formulier in de browser krijgt

- **Datum:** 19 december 2026
- **Besluit:** onder het verslag staat de pagina `/beheer/wedstrijden/<nummer>/verslag/voorbeeld` met alleen het voorbeeld, voor dezelfde rollen als het formulier (#2219).
  Een link aan het eind van de regel met Opslaan opent hem in een nieuw venster.
  Het formulier stuurt zijn waarden over een `BroadcastChannel` met het nummer van de wedstrijd in de naam.
- **Waarom:** zo zet je het voorbeeld naast het formulier zonder het formulier smaller te maken, en wordt er niets bewaard.
- **Alternatieven:** het voorbeeld alleen achter de schakelaar (dan zie je nooit beide); de waarden via `localStorage` of de server (bewaart invoer of kost een verzoek per wijziging).
- **Keuzes bij het bouwen** (20 december 2026):
  - **De link** is een echte link met `target="_blank"`.
    Een gewone klik opent met `window.open` een los venster in plaats van een tabblad, en een tweede klik gaat naar datzelfde venster.
    Houdt een pop-upblokkade dat tegen, of klik je met Ctrl, Cmd of Shift, dan doet de link zijn gewone werk.
  - **Een venster dat opent,** vraagt de open formulieren om hun waarden.
  - **Gaat een formulier dicht,** dan stuurt het mee wat de server had, zodat het venster zonder nieuw verzoek het opgeslagen verslag toont.
    Staat er nog een formulier van die wedstrijd open, dan volgt het venster dat weer.
  - **De koppen:** het venster heeft de kop "Voorbeeld — Zo ziet de pagina eruit" als `h1`, met daaronder een verborgen kop met de clubs.
    Zo volgen de koppen van de kaarten in het voorbeeld zonder een niveau over te slaan.
  - **De kop en de menu's:** het venster houdt de kop, het menu en de voet van de site en de balk van Beheer, net als de andere voorbeeldpagina's in Beheer.
    Het formulier en de regel met Opslaan staan er niet in.
- **Later:** zie _De link naar het voorbeeld in een eigen venster is kort en heeft een pictogram_ (20 december 2026, #2236).
- **Later:** de naam van het venster is voor alle wedstrijden gelijk, `fansite-voorbeeld` (22 december 2026, #2358).
  Een klik voor een andere wedstrijd laadt zijn pagina in het venster dat al open is.
  Het kanaal blijft per wedstrijd.
