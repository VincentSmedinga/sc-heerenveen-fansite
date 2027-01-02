# De limiet op inloglinks zoekt oude rijen eerst op en probeert na een deadlock opnieuw

- **Datum:** 2 januari 2027
- **Besluit:** `checkAttempt` leest eerst de oude rijen van de tabel met pogingen, zonder slot, en haalt ze dan op `id` weg.
  Zijn er geen oude rijen, dan draait er geen `delete`.
  Elke `delete` en `insert` in `checkAttempt`, en de `delete` in `noteMail`, loopt los via `retryOnDeadlock`.
- **Waarom:** de `delete` op een bereik van tijden zette sloten op de hele index van `attempted_at`.
  Haalde een ander verzoek dan zijn eigen rij weg, dan kwamen ze in een deadlock.
  Alleen opnieuw proberen was niet genoeg: in een run van 200 herhalingen mislukte een opdracht vijf keer achter elkaar.
  Elke opdracht is een eigen transactie, dus opnieuw proberen is veilig.
- **Alternatieven:** alleen opnieuw proberen (niet genoeg, zie hierboven); vaker proberen of ertussen wachten (de oorzaak blijft); heel `checkAttempt` opnieuw draaien (kan een rij dubbel achterlaten); één transactie met een slot (dan wachten alle verzoeken op elkaar).
