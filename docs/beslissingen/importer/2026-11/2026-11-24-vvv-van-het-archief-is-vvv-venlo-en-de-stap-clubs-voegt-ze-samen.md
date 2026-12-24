# `VVV` van het archief is `VVV-Venlo`, en de stap `clubs` voegt ze samen

- **Datum:** 24 november 2026
- **Besluit:** de stap `clubs` van `import:old-site` voegt de club `VVV` die de oude Fansite maakte, samen met `VVV-Venlo` van Wikipedia, als `VVV` er nog is en geen Wikipedia-pagina heeft (#1637).
  De lijst staat in `oldSiteClubMerges` in `old-site-clubs.ts`.
  - **Hoe:** met `mergeChosenClubs` van de redactie (`@fansite/db/club-merge`), niet met `repairClubs`: die verhuist alleen de wedstrijden en de namen, en liet de regels van de stand, de uitslagen, de lijst met namen en de thuisstadions bij een club die dan verdween.
    De club die blijft, is `VVV-Venlo`; de naam `VVV` wordt een andere naam van die club, zodat de import van het archief hem daarna vindt.
  - **Het logboek van het beheer:** een rij `club.merge` zonder account, dus "de import", met wat er verhuisde.
  - **Herhaalbaar:** een tweede run vindt `VVV` niet meer.
    Hebben beide clubs een artikel, of is de naam er niet, dan gebeurt er niets.
- **Waarom:** de kruistabel noemt de club `VVV-Venlo`, en wedstrijd 695 (VVV uit in 1992/93) hing aan de andere club, dus de stap vond geen uitslag.
  Een samenvoeging die alles meeneemt, kan niets verliezen wat de redactie zelf aan de club zette.
- **Alternatieven:** `VVV` in `club-names.ts` zetten (`repairClubs` voegt dan samen, maar verhuist niet alles); de redactie voegt ze samen in het beheer (komt bij een nieuwe kopie van de gegevens terug).
