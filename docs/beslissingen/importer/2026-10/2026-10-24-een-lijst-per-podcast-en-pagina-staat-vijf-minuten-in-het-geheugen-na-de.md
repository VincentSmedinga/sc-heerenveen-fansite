# Een lijst per podcast en pagina staat vijf minuten in het geheugen, na de controle van het adres

- **Datum:** 24 oktober 2026
- **Besluit:** de server bewaart de lijst van elke combinatie van podcast en pagina vijf minuten, met `cacheForKey`.
  Hij controleert de slug en het paginanummer eerst tegen de lijst van podcasts en het aantal pagina's, en bewaart pas daarna iets.
- **Waarom:** een bezoeker kan elk adres bedenken, en een bewaarde lijst per adres zou het geheugen van de server vullen.
  Met de controle vooraf zijn er hooguit zoveel lijsten als er podcasts en pagina's zijn.
- **Alternatieven:** niet bewaren; dat is een query per bezoek.
  Of een grens aan het aantal bewaarde lijsten; dat is meer code en laat een bezoeker de goede lijsten uit het geheugen duwen.
- **Later:** zie _Op `/podcasts` kies je podcasts met selectievakjes in een fieldset_: de sleutel is de lijst slugs van de gekozen podcasts, in de volgorde van de lijst, en alle podcasts zijn dezelfde sleutel als geen.
  De controle vooraf blijft.
