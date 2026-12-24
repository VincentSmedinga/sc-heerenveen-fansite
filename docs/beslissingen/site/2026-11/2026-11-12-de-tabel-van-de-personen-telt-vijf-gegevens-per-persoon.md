# De tabel van de personen telt vijf gegevens per persoon

- **Datum:** 12 november 2026
- **Besluit:** `/beheer/kwaliteit/personen` en `/beheer/kwaliteit/personen/<letter>` tonen de gaten van de personen in vijf kolommen: Naam, Wikipedia, Geboren, Land en Linie (#1165).
  - **Wie telt:** een persoon met een rij in `players`, dus die in minstens één seizoen in onze selectie stond.
    Naam telt een persoon zonder voornaam, ook een speler met één naam: dat blijft een gat tot er een markering "niet te vinden" is.
  - **De letter** volgt de lijst van alle spelers (`letterOf` en `sortPlayers`): de achternaam zonder voorvoegsel, zonder accent, zodat van den Berg bij B staat.
    Een naam zonder letter staat onder `overig`.
  - **De rij van letters** staat boven de tabel als gewone tekst met links, en niet als navigatie: een letter zonder personen is gewone tekst, en een navigatie van het designsysteem kent alleen links.
    De huidige letter is vet, met `aria-current`.
  - **Opslaan en volgende** gaat naar de volgende persoon van de letter met een gat in de kolom, en na de laatste terug naar de letter met een melding.
    De kolommen Naam en Wikipedia leiden allebei naar het deel `naam`.
  - **De snelle lijst** van de linie en het land staat op `/beheer/kwaliteit/personen/snel`, met een link boven de tabel.
    Een oud adres met `?lijst=` of `?deel=` gaat daarheen.
  - **De schakelaar** Wedstrijden en Personen staat boven de tabel van de wedstrijden en die van de personen.
- **Waarom:** de kolommen volgen de delen van het formulier van een persoon uit #1164, zodat een tik op een `?` het goede deel opent.
  Dezelfde letter als de lijst van alle spelers maakt een persoon makkelijk te vinden.
- **Alternatieven:** een kolom Verschil met de import (er is nog geen telling per persoon); de letter van de hele naam (van den Berg zou bij V staan); een navigatie met alleen de letters die personen hebben (de rij springt dan per letter anders).
- **Later:** de tabel van de personen staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/personen` en een letter op `/beheer/spelers/kwaliteit/personen/<letter>`; de snelle lijst op `/beheer/spelers/kwaliteit/personen/snel`; de oude adressen hebben geen doorverwijzing, ook `?lijst=` en `?deel=` op de tabel niet (#1305, zie _De kwaliteit van spelers en personen staat onder Spelers_).
- **Later:** sinds 16 november 2026 telt een gat in Wikipedia of Geboren niet mee als de redactie het markeerde als niet beschikbaar; zie _Een gat dat niemand kan vullen is te markeren als niet beschikbaar_.
- **Later:** sinds 23 december 2026 staat de link naar de snelle lijst niet meer boven de tabel, maar in de kaart "Andere lijsten" ernaast; zie _Kwaliteit van personen zet de tabel naast de andere lijsten_.
