# De clubs staan onder `/beheer/clubs`, met de clubs zonder land eronder, en Kwaliteit is uit de balk

- **Datum:** 16 november 2026
- **Besluit:** Clubnamen heet Clubs en staat op `/beheer/clubs`, met de pagina's per club op `/beheer/clubs/<club>` (#1306).
  De lijst van clubs zonder land staat op `/beheer/clubs/kwaliteit` (`clubCountryListPath` in `club-country.ts`), met een link bovenaan de lijst van clubs, en de kaart "Te doen" heeft de regel "3 clubs zonder land" naar die lijst.
  `kwaliteit` is een vaste naam naast het dynamische deel van een club, en een vaste naam wint in Next.js.
  De kaarten van die lijst hebben het warme vlak.
  Het scherm Kwaliteit is weg uit de balk (`screens.ts`) en de tegels van de startpagina, `/beheer/kwaliteit` en `src/app/beheer/kwaliteit` bestaan niet meer, en `qualityPath` is weg.
  De gedeelde tabelhulp `gap-table.tsx` verhuisde van die map naar `src/app/beheer`.
  De oude adressen `/beheer/kwaliteit`, `/beheer/kwaliteit/clubs/land` en `/beheer/clubnamen` (met de pagina's van een club) geven "niet gevonden", zonder doorverwijzing, zoals de andere (#1303).
  De rollen blijven: de eigenaar en de redacteuren zien de pagina's, een auteur krijgt "niet gevonden".
- **Waarom:** de redactie zoekt het land van een club bij de clubs, en met de laatste lijst verhuisd heeft Kwaliteit geen reden meer (#1303).
- **Alternatieven:** `/beheer/clubs/land` (een club die zo heet botst dan met zijn eigen adres; `kwaliteit` heet geen club, en het is de naam die Stadions en Wedstrijden ook gebruiken); een doorverwijzing van `/beheer/clubnamen` (zie _De oude adressen onder `/beheer/kwaliteit` krijgen geen doorverwijzing_).
- **Later:** sinds 23 december 2026 staat de link naar de clubs zonder land in de kaart "Andere lijsten" naast de lijst, met het aantal eronder (#2422, zie _Elke pagina van het beheer volgt dezelfde indeling_).
