# De migratie van de versies kan opnieuw draaien, want MariaDB maakt DDL niet ongedaan

- **Datum:** 25 oktober 2026
- **Besluit:** migratie `0013_add_article_versions` is zo geschreven dat elke opdracht opnieuw kan draaien (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `FOREIGN KEY IF NOT EXISTS`, `UPDATE ... WHERE updated_by IS NULL` en een `INSERT ... WHERE NOT EXISTS` voor versie 1).
  De volgorde is: de tabel `article_versions`, de kolom `updated_by` leeg, die vullen uit `created_by`, de kolom verplicht maken, de foreign key, en dan versie 1 voor elk artikel zonder versie.
  Versie 1 krijgt de huidige inhoud, `saved_at` gelijk aan `updated_at` en `saved_by` gelijk aan `updated_by`.
- **Waarom:** de site draait de migraties als hij start (zie _De site draait de migraties als ze start_), en MariaDB kan `CREATE TABLE` en `ALTER TABLE` niet in een transactie terugdraaien.
  Een migratie die halverwege stopt, laat het schema half veranderd achter, en `drizzle` schrijft de migratie dan niet op als klaar.
  Zonder deze opzet zou de volgende start stranden op "kolom bestaat al", en moest de eigenaar met de hand herstellen.
  Nu is herstellen: de oorzaak oplossen (een volle schijf, een verbroken verbinding) en de site opnieuw starten.
- **Hoe een half uitgevoerde migratie eruitziet:** na opdracht 1 bestaat de lege tabel `article_versions`; na 2 heeft `articles` de kolom `updated_by` zonder waarden; na 3 en 4 is die gevuld en verplicht; na 5 heeft hij zijn foreign key; en na 6 zijn de versies er, alleen is de migratie niet als klaar opgeschreven.
  Een test (`article-versions-migration.test.ts`) zet de database op elk van die punten en draait de migratie dan, op artikelen die er al zijn.
  Zolang de migratie niet klaar is, blijven de pagina's voor bezoekers werken, want hun queries noemen de kolommen die ze nodig hebben; alleen het beheer van artikelen geeft een fout.
- **Wat de test niet bewijst:** de migratie is niet op de echte gegevens van acceptatie of productie gedraaid.
  Het back-up vóór een migratie op productie (#33) blijft het vangnet.
- **Later:** die back-up vóór een migratie op productie hoort sinds 26 oktober 2026 bij #347; zie _Back-ups zijn een dagelijkse dump op de host, 14 dagen bewaard, en een terugzetting die we één keer echt testen_.
- **Alternatieven:** de kolom meteen verplicht toevoegen met een standaardwaarde (MariaDB vult bestaande rijen dan met 0, en de foreign key faalt); een migratie in twee stappen, een release met de kolom leeg en een met de eis (twee releases voor iets wat in één opdrachtenrij past); alleen een tabel zonder `updated_by` (de kolom is een eis van het issue).
