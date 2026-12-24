# De redactie voegt twee personen samen in het beheer

- **Datum:** 10 november 2026
- **Besluit:** de redactie voegt twee personen van één speler samen vanuit het formulier van een speler, op een bevestigingspagina (#977).
  Een speler die van naam verandert, heeft twee personen: de ene met de oude naam, de andere met de nieuwe.
  Tot nu toe was een samenvoeging een regel in `personTitleAliases`, en dus een pull request.
  - **Twee wegen, één pagina:** de weigering "Deze pagina hoort bij een andere persoon" heeft een link naar het samenvoegen met die persoon.
    Daarnaast heeft het formulier het blok "Dezelfde persoon als", waarin de redactie de andere persoon zoekt en kiest.
    Beide leiden naar `/beheer/spelers/samenvoegen`.
  - **De code van de importer:** het beheer voegt samen met `mergePersonInto` en `mergePlayerInto` uit `@fansite/db/person-merge`.
    `mergeChosenPersons` doet dat in één transactie met de regel in het logboek, en `planPersonMerge` rekent vooraf uit wat er gebeurt.
  - **De redactie kiest wie blijft:** de standaard is de persoon met een artikel op de Nederlandse Wikipedia, anders de oudste, en een link wisselt de twee om.
    De titel van de persoon die verdwijnt staat daarna in `person_pages`, zodat de import hem bij dezelfde persoon vindt.
  - **Welke waarde blijft:** een waarde van de redactie gaat voor, dan die van de persoon die blijft, en een leeg veld wordt uit de andere persoon gevuld.
    Dat is de regel van `mergePersonInto` sinds #1051, nu in `mergedPersonValues`; de bevestigingspagina toont elk verschil vooraf.
    De regel geldt nu ook voor de Wikipedia-pagina: blijft een persoon zonder pagina, dan krijgt hij de pagina van de andere.
    De importer liet altijd de persoon met de titel blijven, dus daar verandert niets.
  - **Geen ongedaan maken:** de bevestigingspagina en één regel `person.merge` in het logboek zijn de bescherming.
    De regel noemt beide personen met nummer, naam en titel, de spelersrijen en titels die verhuisden, de aantallen en de waarden die verdwenen.
    De migratie `0068_add_person_merge_action` voegt de actie toe.
  - **De knop noemt beide personen:** op de knop staat "Voeg X samen met Y", niet alleen "Voeg samen".
    Twee personen met dezelfde naam krijgen hun nummer erachter.
  - **Een tabel van drie kolommen:** het gegeven, de persoon die blijft en de persoon die verdwijnt, met kopcellen.
    Wat er daarna geldt, staat in zinnen onder de tabel, zodat de tabel op een telefoon past.
- **Waarom:** een samenvoeging die een pull request vraagt, is bij elke naamswijziging werk voor een Builder.
  Twee manieren om samen te voegen kunnen elkaar tegenspreken, dus het beheer en de importer delen één functie.
  Een vaste regel voor wie blijft, faalt bij twee personen zonder artikel of met twee artikelen.
  Terugdraaien vraagt een kopie van de verdwenen persoon en van elke verhuisde rij, en dat is veel meer werk dan een samenvoeging die zelden voorkomt.
  Een knop met alleen "Voeg samen" heeft een toegankelijke naam nodig die anders is dan de tekst die je ziet; met de namen op de knop zijn die twee gelijk.
- **Alternatieven:** een aparte pagina "Personen samenvoegen", los van de rij waar de redactie het probleem ziet.
  Alleen de lijst in de code, de weg die we verlaten.
  Altijd de waarde van de persoon die blijft (een waarde die de redactie instelde, gaat dan verloren).
  Een kopie bewaren en een knop "Maak ongedaan".
  Een vierde kolom "Na het samenvoegen" in de tabel (te breed voor een telefoon).
