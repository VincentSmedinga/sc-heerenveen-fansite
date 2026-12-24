# Wat een supporter op de Fantest verstuurt, staat in `quiz_entries`

- **Datum:** 25 november 2026
- **Besluit:** migratie 0117 maakt `quiz_entries`, met per supporter en quiz één rij (#1482):
  de tien antwoorden als plaatsen 1 tot en met 4 in een kolom met JSON, de score, `blocked` en het moment van versturen.
  `supporter_id` heeft een unieke sleutel samen met `quiz_id`, en wordt leeg bij het opheffen van het account (`ON DELETE SET NULL`).
  De rij gaat weg met haar quiz.
  De kopie van acceptatie krijgt de tabel zonder rijen.
- **Waarom:** de tien antwoorden worden altijd samen geschreven en gelezen, dus een rij per antwoord voegt niets toe.
  Het issue vraagt dat de kopie de antwoorden leegt.
- **Alternatieven:** een rij per antwoord (tien keer zoveel rijen voor dezelfde cijfers); de rij meenemen in de kopie zonder `supporter_id`, zoals bij de andere spellen.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
