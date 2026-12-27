# De pagina "Pagina niet gevonden" zet zelf de titel van de tab

- **Datum:** 27 december 2026
- **Besluit:** elke "niet gevonden" heet in de tab "Pagina niet gevonden – sc Heerenveen Fansite", ook waar die eerder zonder de naam van de site stond.
  De component `NotFoundTitle` in `not-found.tsx` zet die titel na het laden in de browser.
  Hij zet een eigen `title` vooraan in de `head`, houdt die daar met een `MutationObserver` en haalt die weg als de pagina verdwijnt.
  `e2e/not-found-title.spec.ts` leest de titel na het laden voor elk soort adres, ook in Beheer.
- **Waarom:** de HTML van de server heeft de goede titel, maar Next.js vervangt die in de browser door de titel van de route (WCAG 2.2, 2.4.2).
  Een plek dekt elke route, ook een nieuwe.
  Alle andere titels op de site eindigen op de naam van de site, en een adres zonder route heette al zo.
- **Nadeel:** zonder JavaScript komt de titel van de server, en die had al "Pagina niet gevonden".
  De oplossing hangt aan de `head`, die React ook beheert.
- **Alternatieven:**
  - In elke `generateMetadata` nagaan of de pagina bestaat: tientallen plekken, met dezelfde vragen aan de database, en een nieuwe route kan het vergeten.
  - `document.title` zetten in een effect: Next.js kan de titel daarna nog vervangen, en React merkt de wijziging in zijn eigen element niet op.
  - "Pagina niet gevonden" zonder de naam van de site laten waar dat al zo was: dat voldoet aan 2.4.2, maar geeft twee titels voor dezelfde pagina.
