# Het logboek van het beheer krijgt één schrijffunctie, en alleen toevoegen

- **Datum:** 25 oktober 2026
- **Besluit:** `audit_log` heeft per actie één rij: `created_at`, `user_id`, `action` (`item.hide` of `item.show`), `item_id` en `reason`.
  Alleen `recordAction` (`apps/site/src/beheer/audit-log.ts`) schrijft erin, binnen dezelfde transactie als de wijziging zelf, dus er is geen wijziging zonder regel en geen regel zonder wijziging.
  Een actie die niets verandert, zoals een bericht verbergen dat al verborgen is, schrijft niets.
  Er is geen code die een rij wijzigt of verwijdert, en `audit-log.test.ts` leest de broncode van de site, de importer en het databasepakket om dat vast te houden: alleen `schema.ts` en `audit-log.ts` noemen de tabel, en `audit-log.ts` doet alleen een `INSERT`.
- **Wat erin staat, en wat niet:** het nummer van het account en niet het e-mailadres, want de rij blijft bewaard en het adres van een ander is niet nodig om te weten wie het was (`admin_users` heeft het adres).
  De reden is tekst van een moderator, hoogstens 300 tekens, en de pagina toont haar als tekst.
  `recordAction` kopieert alleen die vier velden, dus een verzoek of een token kan er niet per ongeluk in komen.
  `item_id` heeft geen foreign key, zodat de rij blijft als het bericht verdwijnt (bijvoorbeeld als zijn bron wordt verwijderd).
  `user_id` heeft er wel een, zonder `ON DELETE`: een account met regels in het logboek is niet te verwijderen, en `admin:revoke` zet het uit.
- **Waarom:** het logboek moet bewijzen wat een moderator deed, ook als die het later anders zegt, en daarvoor mag de site het niet kunnen aanpassen.
- **Beperking:** "alleen toevoegen" is een afspraak in de code met een test, geen recht in de database.
  De databasegebruiker van de site kan een rij nog wijzigen met eigen SQL, en een trigger of een gebruiker zonder `UPDATE` en `DELETE` verandert dat.
  Dat kan later, als we het logboek tegen iemand met toegang tot de database moeten bewijzen.
- **Alternatieven:** triggers die `UPDATE` en `DELETE` weigeren (de gebruiker met het recht `TRIGGER` kan ze weer weghalen, en het is meer om te onderhouden dan dit issue vraagt); het e-mailadres in het logboek zetten (persoonsgegevens, en een adres dat verandert).
- **Later:** het logboek heeft ook de acties van de artikelen; zie _Een artikel schrijven geeft vier acties in het logboek, en schrijft alleen als er iets veranderde_.
- **Later:** het logboek heeft ook regels van de import, zonder account, en de functie staat in het databasepakket; zie _Het logboek van het beheer heeft ook regels van de import, zonder account_.
- **Later:** één opdracht mag regels verwijderen: `clear-fans-input.ts` haalt op acceptatie de regels met de acties over verhalen en fans weg, voordat Fans openbaar wordt genoemd (22 december 2026); zie _De testinvoer van Fans gaat weg met één opdracht die eerst telt, alleen op acceptatie_ in `hosting-en-data/`.
  `audit-log.test.ts` neemt dat bestand als enige uit van de controle op `DELETE`, en toetst dat het alleen `DELETE FROM audit_log WHERE action IN (…)` bevat.
- **Lezen:** er is nog geen scherm voor.
  `docs/acceptatieomgeving.md` heeft de vraag voor phpMyAdmin.
