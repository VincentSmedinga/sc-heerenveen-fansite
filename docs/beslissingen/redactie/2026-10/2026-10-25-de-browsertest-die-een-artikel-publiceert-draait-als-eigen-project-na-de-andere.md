# De browsertest die een artikel publiceert, draait als eigen project na de andere

- **Datum:** 25 oktober 2026
- **Besluit:** `e2e/writing.spec.ts` heeft een eigen Playwright-project, `chromium-writing`, dat pas begint als `chromium` helemaal klaar is.
  `e2e/admin.ts` maakt een beheerder naast de moderator, elk met een sessie, en `adminCookie(host, rol)` geeft het cookie.
  De teardown verwijdert ook de artikelen van die accounts, voor de logregels en de accounts.
- **Waarom:** een gepubliceerd artikel is het nieuwste en wordt de kaart op de homepage, en dan zou de test van de kaart in `articles.spec.ts` falen, afhankelijk van wie eerst kwam.
- **Alternatieven:** de test het artikel meteen laten intrekken (een korte tijd blijft het zichtbaar, en parallelle tests zien het dan soms); de test van de kaart minder streng maken (hij toetst dan minder).
- **Later:** zie _Artikelen schrijven vraagt JavaScript, lezen niet_ (27 oktober 2026): `writing.spec.ts` schrijft het artikel nu met de editor, en alleen met JavaScript.
  Het lezen van het gepubliceerde artikel zonder JavaScript staat nog in dezelfde test.
