# "Eerder" toont alleen echte naamswijzigingen

- **Datum:** 4 november 2026
- **Besluit:** de regel "Eerder: …" onder de kop van een club komt uit de lijst van de redactie, met de periode van elke naam: "Eerder: FC Zwolle t/m 2011/12" (#705).
  De schrijfwijzen van Wikipedia staan er niet meer, ook die van IJsselmeervogels en NEC.
  - **Welke namen:** de namen van de lijst vóór de naam van nu.
    Is de laatste naam van de lijst de naam in de kop (zonder verschil in hoofdletters, accenten en leestekens), dan valt die weg; is het een andere naam, dan komt de kop van de import en zijn alle namen van de lijst eerder.
    Een club zonder lijst, of met één naam, heeft geen regel (`earlierNames` in `src/opponents.ts`).
  - **De toelichting:** onder de regel staat het uitklapblok "Over de namen", alleen als een naam een toelichting heeft, met elke naam, zijn periode en de toelichting als gewone tekst (`ClubNamesNotes`, met `ShortStaff` zoals de kaart Stadion).
    Er is geen nieuw component voor nodig.
- **Waarom:** "Eerder: V.V. IJsselmeervogels" is geen naamswijziging, en een regel "Eerder: N.E.C." zegt de lezer niets.
  Wat de redactie invult, is gecontroleerd.
- **Nadeel:** tot de redactie iets invult, hebben alle clubs geen regel.
- **Alternatieven:** de schrijfwijzen laten staan voor clubs zonder lijst (de regel zegt dan twee verschillende dingen); de toelichting altijd zichtbaar onder de regel (een lange tekst onder de kop, voor wie hem niet zoekt).
