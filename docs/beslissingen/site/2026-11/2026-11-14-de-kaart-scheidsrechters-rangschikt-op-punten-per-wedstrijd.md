# De kaart Scheidsrechters rangschikt op punten per wedstrijd

- **Datum:** 14 november 2026
- **Besluit:** de kaart Scheidsrechters rangschikt op punten per wedstrijd (3 voor een winst, 1 voor een gelijkspel), de hoogste bovenaan, zonder minimum aantal wedstrijden (#1251).
  Bij gelijke punten komt de scheidsrechter met de meeste wedstrijden eerst, dan de achternaam, dan de hele naam.
  De tabel heeft achter V de sleutelkolom P (`tableColumns.pointsPerMatch`), met twee decimalen en een komma, en de legenda noemt hem.
  Bij alle seizoenen is de tabel de top 5 op die volgorde, met elke naam die de vijfde plaats deelt op punten per wedstrijd en wedstrijden, en de regel zegt "de top 5 op punten per wedstrijd".
  Een beslissing door strafschoppen telt zoals in de kolommen W, G en V van dezelfde tabel (`resultOf`), zodat P klopt met wat er staat.
  Op 320 pixels past de tabel alleen als de kop Scheidsrechter mag afbreken, dus de kop van de eerste kolom breekt overal als er geen plaats is (`data-table.css`).
- **Waarom:** in één seizoen komen we veel scheidsrechters maar één of twee keer tegen, dus het aantal wedstrijden zegt weinig.
  Punten per wedstrijd laat zien onder wie het ons goed ging.
  Het gevolg: een scheidsrechter met één winst staat bovenaan, en de kolom met de wedstrijden laat dat zien.
- **Alternatieven:** een minimum aantal wedstrijden, wat in één seizoen bijna alle scheidsrechters wegzet; blijven rangschikken op wedstrijden; de punten niet tonen, wat de volgorde onverklaarbaar maakt.
- **Later:** zie _Een scheidsrechter telt bij alle seizoenen mee vanaf 5 wedstrijden_ (30 november 2026): bij alle seizoenen is er nu een minimum, en de regel onder de tabel noemt het.
- **Later:** zie _Een kaart over één seizoen telt de punten zoals dat seizoen ze telde_ (1 december 2026, #1833).
  Op de pagina van een seizoen tot en met 1994/95 telt een winst 2 punten.
  Bij alle seizoenen blijft het 3, ook voor zo'n seizoen.
  In beide gevallen zegt een regel onder de tabel dat.
- **Later:** zie _De scheidsrechters in Nederland staan op aantal wedstrijden, op een eigen kaart en pagina_ (20 december 2026, #2244): de volgorde is weer het aantal wedstrijden, en de kolom P en de regel over de punten voor winst zijn weg.
