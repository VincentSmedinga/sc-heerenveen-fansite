# De kopie van acceptatie bevat geen accounts van supporters

- **Datum:** 20 november 2026
- **Besluit:** de kopie van acceptatie bevat geen accounts van supporters (#1462).
  De tabellen `supporters`, `supporter_sessions`, `supporter_login_links`, `supporter_login_attempts` en `supporter_email_changes` komen leeg mee (`supporterTables` in `packages/db/src/export-plan.ts`).
  De tabellen van de spellen komen mee zonder verwijzing naar een supporter: die kolom wordt `NULL`.
- **Waarom:** de kopie staat op een computer waar agents in lezen.
  Schermnamen en adressen van echte supporters horen daar niet.
  De naamloze cijfers zijn wel nuttig om een pagina na te kijken.
- **Alternatieven:** de adressen vervangen door verzonnen adressen en de schermnamen houden, zoals bij de beheerders (een schermnaam is van een echte persoon en vaak herkenbaar); ook de tabellen van de spellen leeg laten (dan is op de kopie niets van Fans te controleren).
- **Later:** zie _Wat een supporter op de Fantest verstuurt, staat in `quiz_entries`_ (25 november 2026): die tabel komt zonder rijen mee.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
