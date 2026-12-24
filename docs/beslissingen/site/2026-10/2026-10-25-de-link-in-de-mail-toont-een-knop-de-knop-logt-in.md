# De link in de mail toont een knop; de knop logt in

- **Datum:** 25 oktober 2026
- **Besluit:** `/beheer/inloggen/bevestigen?token=…` logt niet in als je hem opent, maar toont de knop Inloggen; de knop gebruikt de link op en begint de sessie.
  De pagina controleert of de link nog werkt, zonder hem te gebruiken, en zegt anders "Deze link werkt niet".
- **Waarom:** een virusscanner of voorbeeldweergave opent een link in een mail voordat de persoon dat doet (Microsoft 365 heeft dat), en zou een link die maar één keer werkt opgebruiken.
  Dat is één klik meer voor wie inlogt.
- **Alternatieven:** inloggen bij het openen van de link (kortste weg, maar breekbaar bij mailscanners).
