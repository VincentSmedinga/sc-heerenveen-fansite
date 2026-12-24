# Van een bekend bericht van ESPN bewaren we de vroegste tijd

- **Datum:** 13 december 2026
- **Besluit:** van een bekend bericht van `www.espn.nl` bewaart de importer de vroegste van twee tijden: de bewaarde en die uit de feed (#2081).
  - Kop, link en relevantie volgen de feed, en de relevantie rond een wedstrijd kijkt naar de bewaarde tijd.
  - Een nieuw bericht krijgt de tijd uit de feed.
  - Elke andere bron krijgt nog steeds de tijd uit haar feed, ook een latere.
  - De regel staat per bron in `earliestTimeSources` in `apps/importer/src/read-feed.ts`, naast `timeRules`.
  - De migratie `0126_keep_espn_first_seen_time` zet de tijd van een bericht van ESPN op `first_seen_at` als hij later is, ook bij een verborgen bericht.
- **Waarom:** ESPN geeft per bericht één tijd, die meegaat met elke aanpassing, dus oude artikelen schoven weer omhoog.
  Op 13 december 2026 hadden op de kopie van acceptatie 613 van de 908 berichten een latere tijd dan toen de importer ze voor het eerst zag.
  De twee feeds gaven bij 13 van de 14 artikelen die in beide stonden een andere tijd.
  De vroegste tijd ligt het dichtst bij de publicatie.
  Zet ESPN eerst een te late tijd en herstelt het die, dan neemt de importer het herstel over.
- **Gevolg:** publiceert ESPN hetzelfde artikelnummer echt opnieuw, dan blijft het op zijn oude plek.
  Een nieuw artikel heeft een nieuw nummer en komt bovenaan.
  Een te vroege tijd gaat niet vanzelf later; daarvoor is een migratie nodig.
  Was een bericht al verschoven toen de importer het voor het eerst zag, dan blijft die latere tijd staan.
- **Alternatieven:**
  - Altijd de tijd van de eerste keer bewaren: dan komt een herstel van een te late tijd nooit meer binnen.
  - De regel voor alle bronnen: een liveblog die een verslag wordt, blijft dan op zijn begintijd staan.
  - Een latere tijd alleen overnemen bij een nieuwe kop: ook een kleine verbetering van een kop verschuift het bericht dan weer.
    We bewaren geen oude koppen, dus we weten niet hoe vaak dat gebeurt.
  - Een veld voor de publicatie voor laten gaan: de feeds van ESPN hebben dat niet.
