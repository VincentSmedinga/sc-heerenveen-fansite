# De link van een discussie gaat naar het laatste bericht

- **Datum:** 24 oktober 2026
- **Besluit:** de titel in het blok linkt naar het laatste bericht van de discussie, zoals `https://forum.heerenveen.org/d/2859-<titel>/9`.
  De importer bewaart het adres met het nummer van het laatste bericht erin.
- **Waarom:** de regel zegt wie het laatst reageerde en wanneer, en de link brengt de bezoeker bij dat bericht.
  Het forum zelf opent een discussie bij het eerste ongelezen bericht, maar dat weet het alleen in de browser van een ingelogd lid, en onze pagina vraagt het forum niets (principe 3).
  Het forum is nog rustig, dus een bezoeker slaat niet veel ongelezen berichten over, en kan terugscrollen.
- **Hoe:** het nummer is het attribuut `lastPostNumber` van de API.
  Het is hoger dan het aantal berichten als er een bericht is verwijderd, dus de importer telt het niet zelf.
  Heeft het antwoord geen bruikbaar nummer, dan linkt het adres naar de discussie zelf.
  Het adres verandert nu met elk nieuw bericht, dus de import herkent een discussie aan het id en niet aan het adres.
- **Alternatieven:** naar het begin van de discussie linken, zoals eerst.
  Of het forum laten kiezen: een extensie of instelling op het forum die ingelogde leden bij het eerste ongelezen bericht laat beginnen, voor elke link naar het forum.
