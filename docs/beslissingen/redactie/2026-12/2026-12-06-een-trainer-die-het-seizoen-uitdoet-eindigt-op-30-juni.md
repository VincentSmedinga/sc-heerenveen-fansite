# Een trainer die het seizoen uitdoet, eindigt op 30 juni

- **Datum:** 6 december 2026
- **Besluit:** de fout dat een hoofdtrainer na de laatste wedstrijd lijkt te vertrekken, lossen we op in de gegevens, niet in de code (#1973).
  Een trainer die het seizoen uitdoet, eindigt op 30 juni, de laatste dag van het seizoen.
  Zijn opvolger begint in juli of later.
  Een dag na de laatste wedstrijd van een seizoen en vóór 1 juli is dus nooit het einde of het begin van een trainer.
  De opmerking boven `headCoaches` in `packages/db/src/staff-seed.ts` zegt dat.
  - **Ron Jans** eindigt op 30 juni 2012, met de precisie `day`.
    Hij tekende op 29 mei 2012 bij Standard Luik, na het seizoen, en die dag stond tot nu als zijn einde in de seed.
  - **Jurgen Streppel** eindigt op 30 juni 2018, met de precisie `day`.
    Zijn vertrek werd op 13 maart 2018 bekend en ging in na afloop van 2017/18; tot nu stond 13 mei 2018 als einde.
  - **Marco van Basten** begint in juli 2012, met de precisie `month`, zoals Trond Sollied in 2008.
    Hij werd aangekondigd als trainer voor 2012/13.
    Wikipedia geeft alleen maanden, en als begin juni 2012; we nemen juli, de eerste maand van dat seizoen.
    De begindatum hoort bij de sleutel van de rij, dus migratie `0124_set_van_basten_start` zet hem in de bestaande rij om, met een `UPDATE`.
    Een nieuwe rij met een `DELETE` van de oude zou zijn cijfers in `match_coach_ratings` wissen.
- **Waarom:** met 29 mei 2012 als einde en juni 2012 als begin toonde de seizoenspagina van 2011/12 twee trainers, met "tot 29 mei 2012" en "vanaf jun 2012".
  Jans coachte het hele seizoen: de laatste wedstrijd was op 6 mei 2012.
  In Seizoen voor seizoen eindigde Jans op 92 procent van 2011/12, en begon Jan Olde Riekerink 13 procent in 2017/18.
  Het is dezelfde keuze als bij de eerste termijn van Foppe de Haan (zie _De eerste termijn van Foppe de Haan eindigt op de laatste dag van 2003/04_) en bij Jan Everse, Gertjan Verbeek, Ole Tobiassen en Kees van Wonderen.
  Elke plek die trainers toont, leest de rijen van `staff`: de kaart, de grafiek en de trainercijfers kloppen dus allemaal tegelijk.
  De dag waarop een trainer elders tekende of zijn vertrek aankondigde, zegt niets over zijn laatste dag bij ons.
- **Alternatieven:** een regel in de code die een grens na de laatste wedstrijd naar 30 juni schuift.
  Die moet op elke plek de laatste wedstrijd van het seizoen weten, en dan is een datum in de seed niet de datum die de site gebruikt.
  We nemen die regel pas als dezelfde fout vaker terugkomt.
  Alleen de rij van Jans aanpassen (dan staat Van Basten met een begin in juni nog in 2011/12).
  Het begin van Van Basten op de dag 1 juli 2012 zetten (Wikipedia geeft geen dag, en we raden niet).
- **Let op:** er is geen import nodig, want er ligt geen wedstrijd tussen 6 mei en 2 augustus 2012, en tussen 12 mei en 10 augustus 2018.
