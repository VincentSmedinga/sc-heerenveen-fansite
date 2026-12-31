# Een test bewaakt de twee woorden waarop de controle van buitenaf zoekt

- **Datum:** 31 december 2026
- **Besluit:** een test in `apps/site` faalt als `Laatste nieuws` niet in één stuk in de HTML van `/` staat, of `Enkele gegevens van spelers` niet in die van `/bronnen`.
  De melding zegt dat je dan ook UptimeRobot en `docs/productie.md` aanpast.
- **Waarom:** wie de tekst later wijzigt, breekt anders een controle zonder dat iemand het merkt.
  Het eerste woord voor `/bronnen` stond nooit in één stuk in de HTML, want het kopanker splitste het laatste woord.
- **Alternatieven:** alleen in de documentatie zeggen dat je de live HTML nakijkt.
