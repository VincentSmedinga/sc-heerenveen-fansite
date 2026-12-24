# De namen per periode komen één keer uit een vaste tabel, en daarna van de redactie

- **Datum:** 6 december 2026
- **Besluit:** een vaste tabel in `@fansite/db` (`clubNameHistory` in `club-name-history.ts`) heeft de namen van de 14 clubs die van naam veranderden, met hun start (#1968).
  Een stap na de migraties, naast `migrateStadiums` (in `migrateDatabase` en in `prepareDatabase`), vult `club_name_periods` voor elke club uit de tabel die bestaat, nog geen lijst heeft en waarvan de redactie nooit een lijst opsloeg of weghaalde (`club-name.save` of `club-name.reset` in het logboek).
  Daarna houdt de redactie de lijsten bij in het beheer.
  - **Een club vinden:** op zijn adres (slug), dat niet verandert als de club een andere naam krijgt.
  - **De namen in `club_names`:** de stap zet elke naam die de club nog niet heeft ook in `club_names`, zoals opslaan in het beheer doet.
    Hoort een naam bij een andere club, dan slaat de stap die hele club over en zegt hij dat in één regel van de uitvoer, met de naam en de andere club.
  - **Het logboek:** de stap schrijft er niets in, want geen redacteur deed het.
  - **Opnieuw draaien:** een club met een lijst slaat hij over, dus een tweede run schrijft niets.
    Een lijst die de redactie weghaalde, komt niet terug.
  - **Een naam vaker:** een club die naar een naam terugging, heeft die naam twee keer in zijn lijst, zoals ADO Den Haag (FC Den Haag, ADO Den Haag vanaf 1992/93, FC Den Haag vanaf 1994/95, ADO Den Haag vanaf 1996/97).
  - **De bron:** de geschiedenis van de namen in het artikel van elke club op nl.wikipedia, gelezen op 6 december 2026.
    FC Emmen staat er niet in: het artikel noemt alleen jaren (Emmen tot 2005, FC Emmen daarna) en geen seizoen.
  - **Wat niet verandert:** geen club krijgt een andere naam, slug of adres, en geen club wordt gesplitst of samengevoegd (de grens van #1964, in `importer/`).
- **Waarom:** de lijst van de redactie is al de plek voor namen per periode, en de pagina's lezen haar al.
  Eén vulling uit gecontroleerde bronnen scheelt de redactie werk per club, en de pull request laat elke naam zien.
  Een stap die opnieuw kan draaien, werkt ook op productie, waar de clubs pas na de migraties komen.
- **Alternatieven:** een migratie met de namen (die draait op productie voordat er clubs zijn); de redactie typt de namen zelf in het beheer (niet nagekeken, en op productie nog een keer); de namen in de lijst van de importer, `clubFullNames` (dan mengt het vinden van een club met wat de site toont, en elke run van de import overschrijft wat de redactie veranderde).
