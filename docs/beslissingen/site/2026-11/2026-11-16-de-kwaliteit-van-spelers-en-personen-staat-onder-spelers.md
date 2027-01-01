# De kwaliteit van spelers en personen staat onder Spelers

- **Datum:** 16 november 2026
- **Besluit:** de tabel van de personen, de snelle lijst van linie en land, de namen, de vaste plaatsen met de quiz en de verschillen in spelerscijfers en spelersgegevens staan onder `/beheer/spelers/kwaliteit` (#1305).
  `playerQualityPath` in `src/beheer/quality.ts` is het begin; `personQualityPath` is `.../personen` (met `.../personen/<letter>` en `.../personen/snel`), `namesQualityPath` is `.../namen`, `usualSlotsPath` is `.../plaatsen` (met `.../plaatsen/vragen`).
  De verschillen hebben het seizoen achter de naam van de lijst: `.../spelerscijfers/<seizoen>` (`statDifferencesPath`) en `.../spelersgegevens/<seizoen>` (`fieldDifferencesPath`).
  Boven de lijst van spelers staat een link naar de tabel van de personen, en elke pagina eronder heeft een link terug naar Spelers.
  `/beheer/spelers/kwaliteit` zelf is geen pagina.
  De doorverwijzing van de tabel van de personen naar de snelle lijst (`?lijst=` en `?deel=`) is weg, zoals de andere (#1303).
  De kaart "Te doen" telt de personen met een gat (naar de tabel) en de spelerscijfers en spelersgegevens die op een besluit wachten (naar de pagina van het seizoen met de meeste recente verschillen).
  De kaarten hebben het warme vlak, en niemand krijgt of verliest toegang: de eigenaar en de redacteuren zien de pagina's, een auteur krijgt "niet gevonden".
- **Waarom:** de redactie zoekt een gat bij het onderwerp (#1303).
  De lijsten staan onder `/beheer/spelers/kwaliteit` en niet naast `[id]`, zodat een vaste naam als `personen` of `namen` geen dynamisch deel van het niveau van een speler overlapt.
  Het seizoen staat achter de naam van de lijst, zodat een seizoen en een vaste naam (`snel`, een letter) nooit op één niveau staan.
- **Alternatieven:** `/beheer/spelers/personen` en `/beheer/spelers/namen` zonder `kwaliteit` (dichter bij Spelers, maar naast `[id]` en `nieuw`, en minder duidelijk dat het een lijst met gaten is); het seizoen voor de naam van de lijst, zoals het was.
- **Later:** sinds 23 december 2026 staat de link naar de tabel van de personen niet meer boven de lijst van spelers, maar in de kaart "Andere lijsten" eronder; zie _De lijsten van Wedstrijden en Spelers houden de volle breedte, met hun links in kaarten_.
- **Later:** zie _De kant van een speler verdwijnt uit de database en het beheer_ in `hosting-en-data/` (30 december 2026): `.../plaatsen/vragen` bestaat niet meer.
- **Later:** zie _Gegevens is de plek van de kwaliteitslijsten in het menu_ (1 januari 2027): het menu markeert Voetbal › Gegevens op deze lijsten, en hun teruglink gaat daarheen.
  De adressen blijven.
