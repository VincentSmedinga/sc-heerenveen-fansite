# De server leest de manifests van schijf

- **Datum:** 25 oktober 2026
- **Besluit:** de server leest `manifests/components.json`, `manifests/docs.json` en de bestanden waar die naar verwijzen uit de document root van het subdomein, bij elk verzoek opnieuw.
  Hij vindt die map zelf: `../public_html`, vanaf de map met `server.mjs`.
  Hij leest alleen `.json` onder `manifests/`, en `STORYBOOK_DIR` kan de map vervangen.
- **Waarom:** de standaardbron van de bibliotheek haalt de manifests op van het adres van het verzoek zelf.
  Een verzoek met een andere `Host` laat de server dan bij een andere host ophalen, en elk verzoek zou een verzoek van de server aan zichzelf kosten.
  Van schijf lezen kost niets, doet geen verzoek, en kan niet verouderen: rsync vervangt de bestanden, en het volgende verzoek leest de nieuwe.
  De map is `../public_html` omdat de workflow de app naast de document root zet, vanuit hetzelfde pad (`DEPLOY_PATH`), dus er is geen tweede pad dat gelijk moet blijven.
  Zonder cache is er niets dat langer duurt dan een deploy.
  Lezen en parsen van de manifests kost enkele milliseconden.
- **Alternatieven:** de manifests via HTTPS ophalen van `https://ds.heerenveen.org/manifests/…` (een verzoek aan zichzelf, en de server moet dan een vast adres kennen); een cache op de wijzigingstijd van de bestanden (sneller, maar meer code voor iets wat enkele milliseconden kost).
