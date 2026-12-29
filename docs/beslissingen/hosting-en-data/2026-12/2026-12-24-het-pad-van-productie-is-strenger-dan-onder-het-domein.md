# Een pad van productie mag niet in `public_html` liggen en geen omweg hebben

- **Datum:** 24 december 2026
- **Besluit:** `DEPLOY_PATH` is een volledig pad onder `/domains/sc.heerenveen.org/`, niet in `public_html` of `private_html`, zonder slash aan het eind.
  `DOCUMENT_ROOT` eindigt op `/domains/sc.heerenveen.org/public_html`.
  Een `.`, `..`, dubbele slash of tweede map `domains` wordt geweigerd.
- **Waarom:** de kopie verwijdert alles wat niet in de build zit.
  `private_html` is bij DirectAdmin een link naar `public_html`, en in `public_html` zou de code van de app openbaar zijn.
- **Alternatieven:** alleen nagaan of het pad met `/domains/sc.heerenveen.org/` begint, zoals in het issue het minimum is.
- **Later:** zie _Een deploy kopieert naar een aparte map en wisselt die in één opdracht om_: acceptatie volgt nu dezelfde regel voor `DEPLOY_PATH`, onder haar eigen domein.
