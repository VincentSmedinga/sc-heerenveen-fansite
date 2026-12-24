# De bank kiest uit wie niet in de basis staat

- **Datum:** 7 november 2026
- **Besluit:** een speler staat in het verslag óf in de basis óf op de bank, en de keuzelijsten van het scherm "Opstelling en bank" en "Wissels" houden daar rekening mee (#838).
  - **Een plek op de bank** toont de spelers van de selectie die niet in de basis staan, en een speler die al op de bank staat, is op een andere plek van de bank niet meer te kiezen.
  - **Een plek in de basis** toont de spelers die niet al in de basis staan, dus ook een speler van de bank.
    Kies je hem, dan wordt zijn plek op de bank leeg gemaakt.
    Een schermlezer hoort dat in een melding die niet te zien is (`role="status"`).
  - **De lijsten volgen de basis:** met JavaScript veranderen ze meteen als de basis of een rol verandert.
    Zonder JavaScript maakt de server ze opnieuw na elke knop en elke keer opslaan, en een speler die dan toch twee keer staat, geeft bij het opslaan een fout bij het veld ("Speler 3 staat al in het verslag, bij Speler 3").
  - **Bij een wissel** toont "Erin" alleen de spelers met de rol Bank, en "Eruit" iedereen die in het verslag staat: wie erin komt, zat op de bank.
    **Later:** zie _De lijst Erin zegt waarom hij leeg is_ (7 november 2026): staat er niemand op de bank, dan zegt het scherm dat bij het veld.
    **Later:** zie _De lijsten van het verslagformulier volgen de opstelling en staan op volgorde_ (10 november 2026): "Eruit" toont met JavaScript alleen wie op dat moment op het veld staat.
  - **De tegenstander** heeft geen keuzelijst, want zijn spelers zijn namen.
    Dezelfde naam twee keer in zijn verslag, ook met andere hoofdletters, geeft dezelfde fout.
  - **Het plakscherm** (#830) leest een speler die twee keer in de tekst staat één keer, en meldt de tweede regel als niet gelezen.
  - **De regels van #828** veranderen niet.
- **Waarom:** de lijst van een plek op de bank liet alle spelers van de selectie zien, ook die in de basis stonden, zodat de bank met een speler uit de basis gevuld kon worden.
  De regels vingen dat pas bij het opslaan op.
- **Alternatieven:** alleen bij het opslaan een fout geven (de beheerder ziet pas daar dat de lijst fout was); een aparte lijst voor de bank in plaats van een rol bij elke speler (een verslag met twee tabellen die elkaar moeten kennen, en een speler verplaatsen vraagt dan weghalen en opnieuw invullen).
