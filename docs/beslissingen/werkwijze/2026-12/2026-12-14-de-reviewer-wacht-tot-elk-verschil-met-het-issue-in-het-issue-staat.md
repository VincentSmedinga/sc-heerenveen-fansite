# De reviewer wacht tot elk verschil met het issue in het issue staat

- **Datum:** 14 december 2026
- **Besluit:** we scherpen _The final check_ in `AGENTS.md` aan (#2116) en maken geen tweede lijst.
  - De Builder legt het hele issue naast de diff, ook de tekst boven de criteria.
  - Elk verschil staat in de beschrijving van de pull request, onder _Verschil met het issue_.
  - De Builder pusht en opent de pull request, maar start de reviewer pas als het issue voor elk verschil een regel "Aangevuld" heeft.
  - De sectie krijgt opdrachten die de open vakjes, de oudere beslissingen en woorden als "every" en "alleen" vinden.
  - Een regel **Later:** staat onderaan de oude beslissing, nooit midden in een lijst.
- **Waarom:** we telden de 64 laatste pull requests met een verslag (#1970 tot en met #2115).
  79 van de 145 bevindingen vroegen geen wijziging in de code.
  Van de 38 eerste verslagen met "niet klaar" hadden er 14 alleen zulke blokkerende bevindingen.
  Die bevindingen gaan het vaakst over een verschil met het issue, tekst die niet klopt of een ontbrekende beslissing.
  _The final check_ noemt die soorten al.
  Wat daar een opdracht kreeg, zoals te brede commentaarregels, komt niet meer terug.
- **Nadeel:** bij een verschil wacht de Builder op de projecteigenaar.
  CI loopt intussen door, dus het wachten kost geen machinetijd.
- **Alternatieven:** een korte eigen stap vlak voor het openen van de pull request; een tweede lijst zegt hetzelfde en wordt ook overgeslagen.
  Alleen een kopje in het sjabloon, zonder te wachten; dan zegt het verslag nog steeds "niet klaar".
- **Later:** zie _De reviewer start zonder te wachten op een regel "Aangevuld"_ (20 december 2026): de Builder wacht niet meer op de regel "Aangevuld", behalve bij een verschil dat de projecteigenaar zelf vraagt.
  De rest van het besluit blijft gelden.
