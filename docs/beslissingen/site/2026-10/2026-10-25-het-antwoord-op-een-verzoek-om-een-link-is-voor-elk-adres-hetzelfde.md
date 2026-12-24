# Het antwoord op een verzoek om een link is voor elk adres hetzelfde

- **Datum:** 25 oktober 2026
- **Besluit:** `requestLoginLink` stuurt elk goed gevormd adres naar `/beheer/inloggen/verstuurd`, met of zonder account, en mailt alleen voor een account dat aanstaat.
  De mail gaat na het antwoord weg (`after` van Next.js), en het antwoord duurt minstens 400 milliseconden, voor elk adres.
  Een adres zonder account krijgt geen mail en geen rij in `admin_login_links`.
  Een adres dat geen adres is, en de rate limit, sturen terug naar het formulier met een melding.
- **Waarom:** wie de pagina bekijkt, kan zo niet nagaan wie een account heeft: niet aan de tekst, niet aan de doorverwijzing, niet aan de tijd.
  Een mail versturen duurt seconden, dus een bekend adres zou anders trager antwoorden.
  De limiet geldt voor elk adres, ook een onbekend, dus de melding "te veel links gevraagd" verraadt ook niets.
- **Beperking:** wie de mailbox van een adres leest, ziet wel of er een mail kwam.
  Dat is de eigenaar van het adres, en geen aanvaller.
  Een mailserver die uitvalt, geeft de bezoeker geen fout: de site schrijft `Could not mail a login link` in het logboek, zonder het adres.
- **Alternatieven:** de mail vóór het antwoord versturen en de tijd gelijktrekken met een vaste wachttijd (de mailserver is dan te traag en te wisselvallig); een mail "er is geen account voor dit adres" sturen naar een onbekend adres (meer mail, en het adres is van een derde).
