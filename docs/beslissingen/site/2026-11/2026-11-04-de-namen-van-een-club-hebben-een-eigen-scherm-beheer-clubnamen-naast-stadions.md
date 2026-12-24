# De namen van een club hebben een eigen scherm, `/beheer/clubnamen`, naast Stadions

- **Datum:** 4 november 2026
- **Besluit:** de tabel, de weergave en het scherm zijn één issue, na #694 dat het patroon van het scherm legde (#705).
  `/beheer/clubnamen` volgt `/beheer/stadions`: dezelfde rollen (alleen een beheerder), dezelfde lijst met filter en zoeken zonder JavaScript, hetzelfde formulier met herhaalde velden, dezelfde regels voor een start, dezelfde functie voor de periodes (`ownListPeriods`, eerder `ownStadiumPeriods`) en dezelfde verversing.
  - **Anders dan Stadions:** er is geen "Overnemen", want de schrijfwijzen van Wikipedia zijn geen naamswijzigingen; ze staan in de zijbalk, alleen lezen.
    Het uitklapblok heet "Lijst weghalen" en laat de schrijfwijzen in `club_names` staan.
    Boven het formulier staat de naam die de site nu in de kop toont, en een melding in gewone tekst als de laatste naam van de lijst een andere is.
  - **Een naam van een andere club:** het formulier weigert hem met een fout bij het veld, en dan wordt niets opgeslagen.
    De controle staat in de transactie van `replaceClubNamePeriods`, op de naam in de kop en de andere namen van de andere clubs, zoals de import zoekt.
- **Waarom:** zonder het scherm blijft de tabel leeg, en #694 bewijst dat de combinatie in één pull request past.
  Eén patroon voor de twee schermen houdt het beheer te leren en te onderhouden.
- **Alternatieven:** twee issues, eerst de tabel met een lijst in de code en dan het scherm (de lijst in de code moet daarna weer weg); `Overnemen` ook hier (maakt van elke schrijfwijze een naamswijziging, wat de lijst juist niet wil zijn).
- **Later:** het scherm heet sinds 16 november 2026 Clubs en staat op `/beheer/clubs`, zie _De clubs staan onder `/beheer/clubs`, met de clubs zonder land eronder_. `/beheer/clubnamen` bestaat niet meer.
