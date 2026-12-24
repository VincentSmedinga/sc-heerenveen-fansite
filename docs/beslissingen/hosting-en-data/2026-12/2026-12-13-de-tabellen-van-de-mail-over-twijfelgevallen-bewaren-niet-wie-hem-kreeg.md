# De tabellen van de mail over twijfelgevallen bewaren niet wie hem kreeg

- **Datum:** 13 december 2026
- **Besluit:** `doubtful_mails` en `doubtful_mail_items` bewaren het moment, de tijden en de berichten met hun kop, maar geen adres en geen account (#2091).
  De dumps en de kopie van acceptatie nemen ze daarom met alle rijen mee.
  De keuze `admin_users.doubtful_mail` komt mee in de kopie, net als de keuze voor de mail over Wikipedia.
- **Waarom:** wie welke mail kreeg, is een persoonsgegeven dat de site niet nodig heeft.
  Zonder dat gegeven kan de kopie de pagina van een mail gewoon tonen.
- **Alternatieven:** een rij per ontvanger, en die tabel leeg in de dumps en de kopie; de tabellen van de mail niet in de kopie.
