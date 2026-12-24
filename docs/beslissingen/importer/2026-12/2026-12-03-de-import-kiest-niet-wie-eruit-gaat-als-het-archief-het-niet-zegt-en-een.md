# De import kiest niet wie eruit gaat als het archief het niet zegt, en een correctielijst vult het aan

- **Datum:** 3 december 2026
- **Besluit:** de stap `opstellingen` van `import:old-site` verzint niet meer wie eruit gaat bij een invaller op het einde van de wedstrijd (#1915).
  Gaan op die minuut meer spelers van zijn team eruit dan er invallers komen, dan wijst de stap niemand aan.
  Het einde is minuut 90, of na verlenging de laatste minuut die iemand van het team speelde.
  De invaller krijgt dan geen wissel.
  Het verslag blijft `bezig`, met de reden `unknown-substitute-out`: het archief zegt niet wie eruit ging.
  De reden staat in het logboek en in het controleverslag.
  - **De correctielijst.**
    `oldSiteSubstitutionCorrections` staat in `apps/importer/src/old-site-substitution-corrections.ts`.
    Per wissel noemt de lijst het seizoen, de code van de wedstrijd in het archief, de invaller, de speler die eruit ging en de bron.
    Er staan twee regels in, met de projecteigenaar als bron: `nec.uit` in `0001` (`thomas.holm` erin voor `dennis.denooijer`) en `rodajc.uit` in `0102` (`thomas.holm` erin voor `jeffrey.talan`).
    Noemt de lijst een wissel, dan volgt de import de lijst, ook vóór het einde.
  - **Een regel die niet past.**
    Staat de wedstrijd niet met een opstelling in het archief, valt de invaller niet in, of gaat de speler niet op die minuut eruit, dan komt de regel in het logboek.
    De import doet dan wat hij zonder de regel zou doen.
  - **Wanneer een regel weg mag.**
    Niet na de run op productie, anders dan bij `oldSiteDateCorrections` en `oldSiteResultCorrections`.
    De stap leidt de wissels in elke run opnieuw af en vervangt ze als ze verschillen, dus zonder de regel verdwijnt de wissel weer.
    Een regel mag weg als de redactie het verslag van die wedstrijd heeft opgeslagen (`match_reports.saved_by`), want de stap laat dat verslag met rust.
  - **Wat gelijk blijft.**
    Vóór het einde en bij evenveel kandidaten als invallers telt nog de volgorde in het bestand.
    Wedstrijd 793 (NAC thuis in de beker, 1994/95) verandert niet: daar gaat op minuut 90 alleen de speler eruit die werd vervangen.
    Het datamodel, de wedstrijdpagina en het beheer veranderen niet.
- **Waarom:** op het einde van een wedstrijd heeft iedereen die uitspeelde minuut eruit 90, dus is iedereen een kandidaat.
  De volgorde in het bestand koos dan de doelman, in precies twee wedstrijden van het archief, en dat maakte de cijfers van drie spelers fout.
  De lijst is zichtbaar in de review, en een import op een andere database geeft hetzelfde.
- **Alternatieven:** nooit de doelman kiezen maar een andere speler (verzint nog steeds).
  Een wissel zonder speler die eruit gaat (vraagt een migratie en een aanpassing van de wedstrijdpagina, het beheer, het live-verslag en de cijfers, voor twee wedstrijden).
  De invaller laten staan als reserve die niet inviel (hij verliest een wedstrijd die hij speelde).
  De redactie zet het in het beheer goed (blijft alleen op acceptatie, en een import op een nieuwe database maakt het weer fout).
