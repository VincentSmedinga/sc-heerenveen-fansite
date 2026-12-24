# Een scheidsrechter is een eigen gegeven, met schrijfwijzen in een eigen tabel

- **Datum:** 20 december 2026
- **Besluit:** een scheidsrechter is een rij in `referees` en een wedstrijd verwijst ernaar met `matches.referee_id` (#2240).
  - **De naam en het land:** voornaam, tussenvoegsel, achternaam en een landcode uit `@fansite/shared/countries`.
    De naam wordt gesplitst zoals de site een naam als tekst splitst (`splitStoredName`, nu in `@fansite/shared/player-name`).
  - **De tekst blijft:** `matches.referee` blijft de tekst van de bron, naast het nummer.
    De import vergelijkt op die tekst, zoals bij stadions.
  - **Schrijfwijzen:** `referee_spellings` verwijst van elke bekende schrijfwijze naar één scheidsrechter.
    Een schrijfwijze die alleen in hoofdletters of accenten verschilt, is dezelfde, zoals "Björn" en "Bjorn".
    De stap na de migraties neemt eerst de namen met een land en dan die met accenten, zodat de naam met accenten blijft.
    Verder voegt de code alleen "Jol", "Koopman", "Temmink", "Wiedemeijer" en "Ronald Wiedemeijer" samen met de volle naam.
  - **De koppeling:** een stap na de migraties koppelt de bestaande wedstrijden, en elke schrijfactie die de tekst kan veranderen koppelt de wedstrijd opnieuw.
  - **Een vervanger:** de wedstrijd hoort bij de eerste man, en een lege opmerking krijgt een zin over de vervanger.
    De import van het archief van de Fansite geeft dezelfde zin, anders maakt een volgende import de opmerking weer leeg.
    Wie de opmerking in Beheer leegmaakt en de tekst laat staan, houdt haar leeg.
  - **Het land:** uit de afkorting tussen haakjes, en voor de Europese scheidsrechters zonder haakjes uit een lijst in de code.
    Die lijst komt voor dertien namen uit Wikidata (CC0) en voor de andere negen uit bronnen die de pull request van #2240 noemt.
    Het land wordt alleen gezet als de scheidsrechter wordt gemaakt, zodat een verbetering blijft staan.
    "SeM" (Servië en Montenegro) is een land dat niet meer bestaat en zegt niets.
  - **Eén tabel:** Nederland en Europa staan in dezelfde tabel; waar een scheidsrechter meetelt, volgt uit de competitie van de wedstrijd.
- **Waarom:** met een stuk tekst telt één man met twee schrijfwijzen dubbel en kan de site geen vlag tonen.
  Koppelen in code na de migraties gebruikt dezelfde regels als een nieuwe wedstrijd, en is te testen en te herhalen.
- **Alternatieven:** een vaste lijst met landen in de code en de naam als tekst bij de wedstrijd; de tekst vervangen door het nummer; twee tabellen voor Nederland en Europa; koppelen in SQL; landen uit Wikidata lezen in de importer (we speelden sinds 2012/13 niet meer in Europa, dus er komen zelden namen bij; die vult de redactie in).
