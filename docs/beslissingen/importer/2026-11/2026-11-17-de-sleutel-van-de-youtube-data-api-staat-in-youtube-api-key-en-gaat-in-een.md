# De sleutel van de YouTube Data API staat in `YOUTUBE_API_KEY` en gaat in een header

- **Datum:** 17 november 2026
- **Besluit:** de sleutel staat als `YOUTUBE_API_KEY` in het `.env` op de host en in `.env.example` met een uitleg, en wordt gelezen met `parseEnv` (`readYoutubeEnv` in `@fansite/shared/youtube-env`).
  Hij gaat mee in de header `x-goog-api-key`, nooit in het adres, en de fetcher stuurt hem alleen naar de host die hij vroeg (een redirect naar een andere host laat hem weg).
  Zonder sleutel, of met een sleutel die geen sleutel kan zijn, slaat de import deze bron over met de reden in het logboek, en de andere bronnen lopen door.
  De projecteigenaar maakt het Google Cloud-project en de sleutel zelf en beperkt hem tot de YouTube Data API v3.
- **Waarom:** een geheim hoort niet in de repository, en een adres met sleutel belandt snel in een logboek of foutmelding.
- **Alternatieven:** de sleutel in de database (het register is openbaar leesbaar voor de site); de sleutel in het adres van de feed.
