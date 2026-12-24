# Een naam die alleen zijn sterretje verliest, zet de import zonder wachten goed

- **Datum:** 2 december 2026
- **Besluit:** de lezer van Wikipedia laat de sterretjes achter de naam van de tegenstander weg, zoals de lezer van de tabellen dat al deed (`clubName`).
  Een opgeslagen wedstrijd waarvan de naam alleen die sterretjes meer heeft, is voor `classify-change.ts` een nieuwe waarde zonder overschrijving, ook in een afgelopen seizoen.
  De import past de wedstrijd dan aan, en wacht niet op de redactie (#1853).
- **Waarom:** een sterretje achter de naam komt van een voetnoot op de pagina en hoort niet bij de club.
  Een andere naam van een gespeelde wedstrijd is anders verdacht, en in een afgelopen seizoen blijft zo'n wijziging liggen tot de redactie kijkt.
  Voor "AZ *" wordt dan "AZ" niet vanzelf goed, terwijl de koppeling met de club klopt.
- **Alternatieven:** de vier rijen met een migratie aanpassen (de volgende pagina met een voetnoot geeft dezelfde fout opnieuw); de wijziging door de redactie laten goedkeuren (de lijst vult zich met een correctie die niemand beoordeelt).
