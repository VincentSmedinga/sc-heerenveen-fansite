# De beheerders krijgen een eigen mail per afwijking, en de import faalt er niet om

- **Datum:** 2 november 2026
- **Besluit:** `mailConflicts` (`packages/db/src/match-conflict-mail.ts`) mailt na elke run van de Wikipedia-import (#577):
  - **Wie:** elk account met de rol `beheerder` dat niet is uitgezet, elk met een eigen mail.
    `ALERT_MAIL_TO` is het adres van de eigenaar voor een import die stilvalt, en dus niet voor dit.
  - **Wanneer:** één mail per afwijking, en één mail als de import een afwijking na zeven dagen overneemt.
    `match_changes.mailed_at` en `taken_over_mailed_at` onthouden dat de mail uit is, zodat de volgende run zwijgt.
  - **Wat erin staat:** de wedstrijd, het onderdeel, beide waarden, de koppeling naar de pagina in het beheer en de dag waarop de import Wikipedia overneemt.
    Geen naam of adres van een redacteur, en geen reden: het adres van de ontvanger is het enige persoonsgegeven.
  - **Als het mislukt:** een mail die niet te versturen is, laat de import niet falen en niet stoppen.
    De run schrijft een regel in het logboek van de import, zonder wachtwoord en zonder adres, en probeert het bij de volgende run opnieuw, want de wijziging blijft ongemaild.
    Een afwijking telt als gemaild zodra één beheerder de mail kreeg: de anderen krijgen hem niet nog eens.
  - **Buiten de transactie:** de mail gaat nadat de wedstrijden zijn opgeslagen, zodat een mailserver die hapert nooit een wedstrijd terugdraait.
- **Waarom:** een redacteur die niet in het beheer kijkt, ziet een afwijking niet.
  Een mail per ontvanger houdt elk adres uit de aanhef van de ander, en `sendMail` laat toch maar één ontvanger per mail toe.
- **Nadeel:** wie een mail kreeg terwijl een andere beheerder hem niet kreeg, merkt dat niet; de afwijking staat wel in het beheer.
  Zonder één beheerder met een actief account gaat er niets uit, en de run zegt dat in het logboek.
- **Alternatieven:** één mail naar `ALERT_MAIL_TO` (de eigenaar is niet altijd de redacteur die de wedstrijd invulde); één mail met alle beheerders in `To` (de adressen staan bij elkaar, en `sendMail` weigert het); de mail in de transactie van de import (een mail die faalt zou de wedstrijden terugdraaien); een mail bij elke run die de afwijking ziet (honderden mails voor één afwijking).
- **Later:** zie _In een seizoen dat voorbij is wint Wikipedia niet vanzelf van de redactie_ (10 november 2026): de mail over een afwijking in een seizoen dat voorbij is noemt geen dag meer, en zegt dat de import Wikipedia niet vanzelf overneemt.
- **Later:** zie _Ieder zet zelf de mail van Wikipedia uit_ in `site/` (12 november 2026): de mail gaat naar elk actief account met de rol `owner` of `editor` dat de keuze `conflict_mail` aan heeft; een auteur krijgt hem nooit.
- **Later:** zie _De mail over een verschil toont een tabel met alleen de verschillen_ in `site/` (29 december 2026): de mail staat in het kader van de huisstijl, met een tabel van wat verschilt in plaats van alleen beide waarden.
