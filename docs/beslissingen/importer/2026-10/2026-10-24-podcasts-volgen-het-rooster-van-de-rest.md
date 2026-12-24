# Podcasts volgen het rooster van de rest

- **Datum:** 24 oktober 2026
- **Besluit:** er komt geen rooster per soort bron.
  De podcastfeeds worden bij elke run van 15 minuten gevraagd, met `ETag`.
- **Waarom:** beide bronnen sturen een `ETag`, dus een run zonder nieuwe aflevering kost een antwoord "niet gewijzigd" en niet de feed van bijna 1 MB.
  Een rooster per soort is extra code voor weinig winst.
  Omroep Abe plaatst ongeveer één aflevering per week, dus de lijst loopt hooguit een kwartier achter.
- **Alternatieven:** podcasts één keer per uur of per dag lezen; dat bespaart een verzoek per run, maar vraagt een manier om per soort te plannen.
