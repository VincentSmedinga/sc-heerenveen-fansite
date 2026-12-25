# De vertaling van `wing half` in de importer blijft zoals ze is

- **Datum:** 25 december 2026
- **Besluit:** de importer blijft de positie `wing half` van Wikidata als middenvelder lezen; een verkeerde linie herstellen we per speler in `personLines` (#2569).
- **Waarom:** een `wing half` is in het voetbal een middenvelder.
  De fout zit in het gebruik van die positie in Wikidata voor vleugelspelers, niet in de vertaling.
- **Nadeel:** een nieuwe vleugelspeler met die positie staat eerst bij de middenvelders.
- **Alternatieven:** `wing half` als aanvaller lezen: dan verhuizen ook de middenvelders die de positie terecht hebben.
  `wing half` overslaan: dan krijgt een deel van de personen geen linie of een andere uit de selectielijsten.
