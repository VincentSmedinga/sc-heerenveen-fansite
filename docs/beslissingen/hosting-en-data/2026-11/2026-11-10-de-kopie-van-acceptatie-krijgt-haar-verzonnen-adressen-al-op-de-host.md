# De kopie van acceptatie krijgt haar verzonnen adressen al op de host

- **Datum:** 10 november 2026
- **Besluit:** `backup.mjs export` stuurt een dump over SSH naar de lokale database, met verzonnen adressen in `admin_users` en zonder rijen in de tabellen met sessies, inloglinks, inlogpogingen, bezoekers en discussies.
  - Een lijst in `packages/db/src/export-plan.ts` zegt van elke tabel van het schema wat de export ermee doet, en een test vergelijkt de lijst met het schema.
  - De export vraagt `mysqldump` om elke tabel bij naam, en stopt als de database een tabel heeft die niet in de lijst staat of als `admin_users` een kolom heeft die de lijst niet kent.
  - De rijen van `admin_users` schrijft de export zelf, uit een query die om het verzonnen adres vraagt; het echte adres leest hij niet.
- **Waarom:** zo komt geen echt adres op de computer van de projecteigenaar, ook niet even.
  Er is geen tussenbestand dat kan blijven liggen of per ongeluk in een commit of een screenshot belandt.
  Een lijst van wat wel mee mag, faalt veilig: een tabel die niemand heeft bekeken, houdt de export tegen in plaats van dat ze meegaat.
- **Alternatieven:** de laatste nachtelijke dump downloaden, laden, de adressen lokaal vervangen en het bestand weghalen.
  Dat is eenvoudiger, maar de echte adressen staan dan even op de schijf.
  Of een lijst van wat niet mee mag, zoals bij de nachtelijke dump (een nieuwe tabel met persoonsgegevens gaat dan mee tot iemand eraan denkt).
- **Later:** sinds _De kopie van acceptatie bevat geen accounts van supporters_ (20 november 2026) komen ook `supporters`, `supporter_sessions`, `supporter_login_links`, `supporter_login_attempts` en `supporter_email_changes` zonder rijen in de kopie.
- **Later:** zie _De kopie krijgt geen citaat en geen toelichting bij een blokkade uit het logboek_ (1 januari 2027): de export schrijft nu ook de rijen van `audit_log` zelf.
