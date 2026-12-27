# Een achternaam en een getal aan het eind van een rij hebben overal hetzelfde gewicht

- **Datum:** 23 november 2026
- **Besluit:** een achternaam is overal het naamgewicht (`--hf-name-font-weight`, 600), en het getal aan het eind van een rij is overal het gewicht van een getal (`--hf-figure-font-weight`, 700) (#1607).
  - **Achternaam:** `PlayerList` met de achternaam eerst (nu een `span` in plaats van een `strong`) en `PickList` volgen `PlayerName`, `PitchPlayer` en de tabellen.
  - **Getal:** `FigureList`, `DescriptionList` met de term links en `OnThisDay` volgen `BarList`, `WinnerList` en de tabellen.
    Twee uitzonderingen: een antwoord in een gestapelde `DescriptionList` is een waarde en geen getal aan het eind van een rij, en een rij met kerngetallen (`KeyFigures`) houdt zijn eigen gewicht.
- **Waarom:** het besluit van 4 november regelde dit alleen voor tabellen.
  Dezelfde naam was daardoor op de ene pagina zwaarder dan op de andere, en hetzelfde getal had vijf gewichten.
  Eén regel is makkelijker te onthouden.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_, dat dit uitbreidt naar lijsten.
- **Alternatieven:** 700 voor een achternaam (dan wordt hij zwaarder dan een rijkop); geen uitzonderingen (de gestapelde antwoorden worden zwaar op elke kaart); alleen lijsten die op een tabel lijken (laat 500 en 600 op twee plekken staan).
- **Later:** zie _Een omschrijving in `DescriptionList` heeft het gewone gewicht_: een antwoord in een gestapelde `DescriptionList` is nu 400 in plaats van 500.
  Een getal met de term links blijft 700.
- **Later:** zie _Elk groot getal is 700, en het gewicht 800 verdwijnt_: een rij met kerngetallen houdt geen eigen gewicht meer en is ook 700.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): `WinnerList` is verwijderd, omdat geen pagina het nog gebruikt.
- **Later:** sinds 27 december 2026 is een getal aan het eind van een rij 600, net als een achternaam; zie _Elk cijfer staat op gewicht 600, ook in tabellen en wedstrijdlijsten_ (#2768).
