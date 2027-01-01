# De importer meet de stand alleen op acceptatie en productie

- **Datum:** 1 januari 2027
- **Besluit:** de stap die de stand bewaart, doet alleen iets als `SITE_ENV` `acceptance` of `production` is.
- **Waarom:** op een eigen computer is er geen server om over te melden.
  Zonder quota telt de meting van de opslag de hele thuismap op, en dat duurt minuten.
- **Alternatieven:** altijd meten, of alleen als `BACKUP_FOLDER` is ingesteld.
  Het eerste maakt elke lokale import en veel tests traag, het tweede laat op de host ook het geheugen weg als die instelling fout is.
