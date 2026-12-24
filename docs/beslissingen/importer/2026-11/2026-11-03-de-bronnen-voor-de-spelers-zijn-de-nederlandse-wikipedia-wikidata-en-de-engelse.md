# De bronnen voor de spelers zijn de Nederlandse Wikipedia, Wikidata en de Engelse Wikipedia

- **Datum:** 3 november 2026
- **Besluit:** het onderzoek (#676) beoordeelt de pagina's van de Nederlandse Wikipedia, Wikidata (CC0) en de Engelse Wikipedia (CC BY-SA 4.0).
  Transfermarkt en andere databanken blijven buiten beeld, zoals bij #414.
- **Waarom:** het zijn open bronnen die bij het bronbeleid passen, en Wikidata heeft het lidmaatschap van een team met data.
- **Alternatieven:** alleen de Nederlandse Wikipedia.
  Dat is geen nieuwe bron, maar het laat misschien gaten in oudere seizoenen.
- **Gevolg:** het onderzoek beoordeelt de bronnen.
  Het besluit om er een te gebruiken in de importer komt na het antwoord van de projecteigenaar.
- **Later:** het onderzoek vond dat de `robots.txt` van Wikidata ons weert, dus Wikidata kan niet met de fetcher.
  De keuze wat we ermee doen, staat als open vraag in `docs/onderzoek-spelers-sinds-1990.md`.
- **Later:** zie _Wikidata is de bron voor de gegevens van een persoon_.
  De `robots.txt` weert alleen de API onder `/w/`; het item per persoon op `Special:EntityData/Q….json` mag wel, dus Wikidata kan met de fetcher.
  Wat het onderzoek over de spelers per seizoen vond, blijft gelden: Wikidata is voor een lijst per seizoen een bovengrens.
