# Een slug vergelijken we letter voor letter

- **Datum:** 24 oktober 2026
- **Besluit:** de queries zoeken een podcast op zijn slug zonder de hoofdletters en accenten te negeren (`collate utf8mb4_bin`).
  De kolom zelf blijft hoofdletterongevoelig en uniek.
- **Waarom:** de kolom houdt twee slugs die alleen in hoofdletters of accenten verschillen buiten het register.
  Een adres moet één podcast noemen, dus `?podcast=Omroep-Abe` is een onbekende podcast en geen tweede adres voor Omroep Abe.
- **Alternatieven:** de collatie van de kolom veranderen in `utf8mb4_bin`; dan staan `omroep-abe` en `Omroep-Abe` allebei in het register.
  Of de pagina de slug laten toetsen; dan kan een andere query dezelfde fout maken.
- **Later:** zie _Op `/podcasts` kies je podcasts met selectievakjes in een fieldset_: een adres mag meer podcasts noemen, elk met zijn eigen slug.
  Elke slug wordt letter voor letter vergeleken, en `?podcast=Omroep-Abe` blijft een onbekende podcast.
