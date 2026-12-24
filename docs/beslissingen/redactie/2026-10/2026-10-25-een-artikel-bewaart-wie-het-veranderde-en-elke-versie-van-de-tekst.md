# Een artikel bewaart wie het veranderde en elke versie van de tekst

- **Datum:** 25 oktober 2026
- **Besluit:** een artikel bewaart elke opgeslagen versie van zijn inhoud in een eigen tabel, `article_versions`, en een kolom `updated_by` zegt wie het artikel het laatst veranderde (#274).
  - `updated_by` is het nummer van een account, met een foreign key naar `admin_users` zonder `cascade`.
    Elke wijziging van het artikel zet hem samen met `updated_at`: een bewerking, het publiceren en het intrekken.
  - Een versie bewaart de titel, het adres, de intro, de tekst en de auteur, met `saved_at` (UTC) en `saved_by` (het nummer van het account).
    Versie 1 is het artikel zoals het voor het eerst is opgeslagen.
  - Een versie komt in dezelfde transactie als de wijziging, via de ene functie `recordVersion` in `apps/site/src/beheer/article-versions.ts`.
    Alleen maken en bewerken geven een versie.
    Publiceren, intrekken en opslaan zonder verschil geven er geen.
  - Niets in de site wijzigt of verwijdert een versie, en `article-versions.test.ts` houdt dat zo, zoals `audit-log.test.ts` voor het logboek.
- **Waarom:** het logboek van beheeracties zegt wie wat deed, maar niet wat er stond.
  Een artikel staat onder onze naam, dus een fout of een omstreden wijziging moet na te gaan en terug te halen zijn.
  De tekst voor elke bewerking weggooien is het enige wat we niet kunnen herstellen.
- **Alternatieven:** alleen het logboek (zoals voorheen: wie en wanneer, niet wat); de oude tekst in het logboek zelf bewaren (dan staat tekst in een tabel die voor feiten is bedoeld, en het logboek wordt groot); een volledige geschiedenis met terugzetten en vergelijken (meer scherm, nog niet nodig).
