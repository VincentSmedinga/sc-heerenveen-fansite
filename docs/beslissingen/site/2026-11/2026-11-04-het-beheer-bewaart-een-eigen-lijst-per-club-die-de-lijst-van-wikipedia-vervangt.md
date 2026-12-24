# Het beheer bewaart een eigen lijst per club, die de lijst van Wikipedia vervangt

- **Datum:** 4 november 2026
- **Besluit:** het beheer bewaart per club een eigen lijst van namen van het stadion, met een start en een toelichting (#694).
  Heeft een club een lijst, dan toont de kaart op zijn pagina alleen die; heeft hij er geen, dan blijft de kaart wat de wedstrijden zeggen (zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_).
  - **De kaart:** `stadiumViewsOf` in `src/opponents.ts` kiest tussen de lijst van de redactie en die van de wedstrijden.
    Een club met een eigen lijst heeft de kaart ook als de wedstrijden geen stadion noemen en ook met de keuze Eredivisie als we hem alleen in de beker troffen; de zijkolom is er dan ook zonder gespeelde wedstrijden.
  - **Het scherm:** `/beheer/stadions` toont de clubs waarvan we wedstrijden hebben, met het label "Eigen lijst", het filter Alles of Eigen lijst en zoeken op de naam.
    `/beheer/stadions/<club>` is de brede pagina met een zijbalk, zoals een wedstrijd: het formulier met de regels in de hoofdkolom, en in de zijbalk "Opslaan", wat de wedstrijden zeggen met de knop "Overnemen", en het uitklapblok "Terug naar Wikipedia".
    **Later:** sinds 12 november 2026 heeft het formulier van een wedstrijd geen zijbalk meer (#1162); het stadion houdt de zijne.
    **Later:** zie _De pagina's van het beheer gebruiken het raster, met de knoppen om op te slaan in de werkbalk_: ook het stadion heeft geen zijbalk meer, en "Opslaan" staat in de werkbalk en aan het einde van het formulier.
    "Overnemen" vult het formulier en slaat niets op; "Terug naar Wikipedia" haalt de hele lijst weg, ook de toelichtingen, na een bevestiging.
    Voor dezelfde rollen als de wedstrijden: alleen een beheerder.
    **Later:** zie _De redactie beheert stadions apart van de clubs, en vult het adres in met één klik_ (16 november 2026): de lijst van de clubs staat nu op `/beheer/stadions/clubs`, en `/beheer/stadions` is de lijst van de stadions.
  - **Geen reden:** een opslag of een "Terug naar Wikipedia" vraagt geen reden, anders dan een wedstrijd.
    Het logboek heeft het nummer van de club en de aantallen (`stadium.save` en `stadium.reset`), en de lijst is te lezen op de pagina zelf.
  - **De tabel:** zie _De eigen lijst van stadions van een club staat in `club_stadiums`_ in `hosting-en-data/`.
- **Waarom:** één regel is genoeg om uit te leggen en te testen, en de redactie ziet precies wat bezoekers zien.
  Een aanvulling op de namen uit de wedstrijden zou aan de spelling van Wikipedia hangen, die bij A-B-A of een andere schrijfwijze breekbaar is.
  Het formulier vraagt geen reden omdat de lijst de eigen tekst van de redactie is en niet een verbetering van gegevens die Wikipedia anders heeft.
- **Nadeel:** een nieuwe naam op Wikipedia verschijnt bij een club met een eigen lijst niet vanzelf.
  De lijst van de wedstrijden staat naast het formulier, dus de redactie ziet het verschil.
- **Alternatieven:** een toelichting of een dag aan een naam uit de wedstrijden hangen (blijft kloppen bij een nieuwe naam op Wikipedia, maar koppelt aan een spelling die we niet beheren); een reden bij elke opslag, zoals bij een wedstrijd (een lijst heeft geen eerdere waarde om te verantwoorden, en de aantallen in het logboek volstaan).
- **Later:** zie _De site toont de naam van het stadion zoals hij op de dag van de wedstrijd was_ (16 november 2026): de eigen lijst is vervangen door de thuisvelden en namen van de stadions, en `club_stadiums` is weg.
