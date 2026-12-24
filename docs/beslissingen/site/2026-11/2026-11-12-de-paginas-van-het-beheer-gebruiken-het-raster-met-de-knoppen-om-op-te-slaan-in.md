# De pagina's van het beheer gebruiken het raster, met de knoppen om op te slaan in de werkbalk

- **Datum:** 12 november 2026
- **Besluit:** alle pagina's van het beheer zijn een `Page.Main` met `areas`, zonder `Page.Sidebar`, `intro`, `sticky` en `wide` (#1181, deel van #206).
  - **De kop** is een `Page.Cell` met het gebied `head`, de inhoud een cel `main`.
    De gebieden staan in `apps/site/src/beheer/areas.ts`, zodat een pagina ze noemt in plaats van ze te schrijven.
    Elke pagina is 64 rem breed, ook die met een tabel.
  - **De werkbalk** (`Page.Toolbar`) heeft het `Filter` van de delen van een wedstrijd en een persoon, `SegmentedLinks` op Kwaliteit, en het zoekveld en de schakelaar op Berichten, Stadions en Clubnamen.
  - **Opslaan en annuleren** staan in de werkbalk en nog een keer aan het einde van het formulier, op de formulieren van een account, artikel, speler, persoon, wedstrijd, verslag, stadion, clubnamen, nieuwe wedstrijd en het verslag plakken.
    De knoppen in de werkbalk horen bij het formulier met het attribuut `form`, dus ze werken zonder JavaScript.
    Het onderdeel `SaveButtons` en de `id`'s van de formulieren (`form-ids.ts`) delen ze.
    Twee knoppen met dezelfde naam doen hetzelfde, dus dat is geen probleem voor een schermlezer.
    De knop in de werkbalk is niet uitgeschakeld terwijl het formulier opslaat, want de pagina is een servercomponent die dat niet weet.
  - **Het verslag van een wedstrijd** heeft het voorbeeld naast het formulier (`ReportWorkspace`, nu in 64 rem), en "Tijdens de wedstrijd", "Tekst plakken", "Wedstrijd afgelopen" en "Verslag weghalen" in een rij over de hele breedte eronder, als een sectie met een naam (`rowStyle`).
  - **Stadions en clubnamen van een club** hebben een tweede kolom met een sectie voor wat Wikipedia zegt.
  - **`/beheer`** zet de kaart Te doen in de tweede kolom en op een telefoon vóór de tegels.
  - **Geen knop in de werkbalk** voor "Bijhouden" (de losse formulieren voor een doelpunt, kaart en wissel slaan elk meteen op), "Wedstrijd afgelopen" (een bevestiging, geen opslag) en "Samenvoegen" (een gevaarlijke actie).
- **Waarom:** een plakkende zijbalk met knoppen bestaat dan niet meer, en aan het einde van een lang formulier wil je opslaan zonder terug te scrollen.
  De Enter-toets in een veld slaat nog op, want de knop in de werkbalk heeft dezelfde waarde als de verborgen eerste knop van het formulier.
- **Nadeel:** de tabellen hebben 64 rem in plaats van 84 rem; de pagina's met `wide` mogen nog opzij scrollen tot #1182 het meet.
  Op de pagina's van een wedstrijd en een persoon die van Kwaliteit komen, is de eerste knop in het document nu "Opslaan en volgende", dus de Enter-toets in een veld doet dat.
- **Later:** de pagina's met `wide` zijn gemeten in #1182: geen enkele scrolt opzij, bij 320 pixels en bij 400% zoom ook niet (zie _De oude opbouw van een pagina is weg_ in `designsysteem/`).
- **Alternatieven:** een plakkende rij onderaan het scherm; de knoppen alleen in de werkbalk (dan is het einde van een lang formulier leeg); "Live" en "Plakken" als links in de werkbalk.
- **Later:** zie _Het formulier van het verslag is één compacte pagina, en het voorbeeld zit achter een schakelaar_ (19 december 2026): het scherm van het verslag heeft het voorbeeld niet meer naast het formulier.
- **Later:** zie _De startpagina van het beheer toont per groep links, en Te doen in drie delen_ (23 december 2026): de kaart Te doen op `/beheer` staat over de hele breedte in plaats van in de tweede kolom.
