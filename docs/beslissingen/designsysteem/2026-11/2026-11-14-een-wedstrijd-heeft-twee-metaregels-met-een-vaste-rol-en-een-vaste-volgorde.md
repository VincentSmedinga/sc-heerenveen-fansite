# Een wedstrijd heeft twee metaregels met een vaste rol en een vaste volgorde

- **Datum:** 14 november 2026
- **Besluit:** `Match` heeft hoogstens twee metaregels, elk met een vaste rol en een vaste volgorde (#1258).
  - **Boven de clubs: wanneer en wat.** De dag (of de tijd bij een wedstrijd die nog komt), de competitie en de ronde, in die volgorde: "za 24 okt 2015 · Eredivisie · Speelronde 9".
    Zonder `competition` staat de ronde na de dag: "za 24 okt · Speelronde 9".
  - **Onder de clubs: waar en wie.** Het stadion en de scheidsrechter, in die volgorde, "Abe Lenstra Stadion · Danny Makkelie", na de doelpunten en `extra` en vóór de link naar het verslag.
    Is er maar één van de twee bekend, dan staat alleen die; is geen van beide bekend, dan is er geen regel.
    `referee` werkt nu ook zonder `competition`.
  - **Elk onderdeel blijft in één stuk** (`.hf-match-part`, een `inline-block` met een grootste breedte van de regel), zodat een regel die te lang is tussen twee onderdelen afbreekt; een onderdeel dat breder is dan de regel breekt zoals eerst.
    De scheidingstekens zijn verborgen voor een schermlezer en de spaties staan erbuiten, zoals voorheen.
  - **`Match` krijgt geen nieuwe eigenschap die de context noemt.** De pagina laat een onderdeel weg door `competition`, `stadium` of `referee` niet door te geven.
- **Later:** de rol van de twee regels (boven: wanneer en wat, onder: waar en wie) geldt niet meer voor een wedstrijd zonder uitslag: die zet de dag eerst in de onderste regel, en een wedstrijd met een uitslag zet de dag achter de ronde (zie _Een wedstrijd toont de regel met de clubs als gewone link, en de dag staat op een eigen plek_, 17 november 2026).
- **Gemeten** in de gebouwde Storybook (de story _Metaregels_, een kaart van 24 rem): een teken van de metatekst is gemiddeld 6,2 pixel breed, niet de 7,6 pixel van de schatting in het issue.
  De regel boven de clubs van een gewone Eredivisiewedstrijd ("za 24 okt 2015 · Eredivisie · Speelronde 9", 42 tekens, 256 pixel) past op 390 en 900 pixel op één regel, en onder 320 pixel (254 pixel beschikbaar) net niet.
  De regel onder de clubs met stadion en scheidsrechter (33 tekens, 209 pixel) past op alle drie de breedtes op één regel.
  Het weekend zonder tijd (51 tekens, 317 pixel) past op 390 en 900 pixel; de langste combinatie ("do 20 mei 21:00 · Play-offs Conference League · Eerste ronde, wedstrijd 1/2", 464 pixel) breekt op 390 en 900 pixel in twee regels, tussen twee onderdelen.
  Op een kaart past dus ongeveer 41 tekens op 320 pixel, 52 op 390 pixel en 54 op 900 pixel, meer dan het issue schatte.
- **Waarom:** de volgorde is op elke kaart dezelfde en leest van groot naar klein; de regel boven de clubs, die de wedstrijd herkenbaar maakt, past bij een gewone wedstrijd op één regel, en een afbreking valt tussen twee onderdelen.
- **Alternatieven:** alles op één regel boven de clubs (te lang: het stadion is bij ruim de helft van de wedstrijden bekend); het stadion boven en de scheidsrechter onder (de bovenste regel wordt te lang); één eigenschap `context` waarmee `Match` zelf onderdelen weglaat (meer API en een nieuw begrip om te documenteren); een afbreking binnen een onderdeel toestaan (een stadion of een competitie in tweeën op een smalle kaart).
- **Later:** zie _De volgorde van de regels van een wedstrijd hangt af van de competitie_ in `site/` (3 november 2026): `competition` kiest de volgorde niet meer, de ronde staat altijd na de dag, en het stadion staat onder de clubs.
- **Later:** zie _Onder een naam begint een wedstrijd met de clubs_ (30 november 2026): met `detailsBelow` staat de regel van boven de clubs eronder.
  De volgorde binnen elke regel blijft gelden.
- **Later:** de dag van een gespeelde wedstrijd heeft geen weekdag meer en altijd het jaartal, zoals "24 okt 2015 · Eredivisie · Speelronde 9" (13 december 2026).
  Zie _Een gespeelde wedstrijd toont de dag van de week alleen in de kop van haar eigen pagina_ en _Een gespeelde wedstrijd heeft altijd haar jaartal_ in `redactie/`.
