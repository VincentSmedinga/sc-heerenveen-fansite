# Een eerder seizoen heeft geen Programma, een uur geheugen en een eigen canoniek adres

- **Datum:** 29 oktober 2026
- **Besluit:** de lijst met seizoenen heeft de seizoenen die wedstrijden in de database hebben, tot en met het lopende, het nieuwste bovenaan.
  Het lopende seizoen staat er altijd in, ook vóór zijn eerste wedstrijd, want de pagina van dat seizoen is `/wedstrijden` zelf.
  Heeft de lijst één seizoen, dan toont de pagina de kiezer niet: er valt niets te kiezen (de projecteigenaar, 29 oktober 2026).
  Een seizoen dat niet in de lijst staat, een seizoen in de toekomst en een adres dat niet de vorm `JJJJ-JJ` heeft (waarin het tweede getal bij het jaar past), geven "niet gevonden".
  Het lopende seizoen op zijn eigen adres (`/wedstrijden/2026-27`) verwijst door naar `/wedstrijden`, met een tijdelijke doorverwijzing, want vanaf 1 juli is dat seizoen een eigen adres.
  Een eerder seizoen heeft geen kaart Programma, want er valt niets meer te spelen, en de balk "Op deze pagina:" linkt er dan ook niet naar.
  De overige kaarten tonen hun gewone zin als ze voor dat seizoen niets hebben.
  De gegevens van een eerder seizoen blijven een uur in het geheugen, die van het lopende seizoen vijf minuten.
  De titel van de pagina noemt het seizoen ("Wedstrijden 2025/26"), een eerder seizoen heeft zijn eigen adres als canoniek adres, en alleen het lopende seizoen staat in de sitemap.
  De kop `h1` blijft "Wedstrijden", want de keuzelijst ernaast noemt het seizoen al en een kop met het jaar herhaalt haar (de projecteigenaar, 29 oktober 2026).
  Een bezoek aan een eerder seizoen telt als een bezoek aan `/wedstrijden`.
  De afbeelding van een kaart van een eerder seizoen noemt het seizoen onder de afbeelding ("Seizoen 2025/26") en in de naam van het bestand.
- **Waarom:** een afgelopen seizoen verandert niet meer, dus een uur geheugen is genoeg.
  De pagina vraagt eerst de lijst met seizoenen en daarna pas de gegevens, want het geheugen houdt een regel per gevraagd seizoen, en een bezoeker kan elk adres met de juiste vorm verzinnen.
  Een afbeelding die later wordt gedeeld, heeft geen adres meer bij zich, dus het seizoen staat erop.
  Een telling per seizoen zou een rij per adres met die vorm zijn, en het is dezelfde pagina.
- **Alternatieven:** het seizoen aan elk adres toevoegen ook voor het lopende seizoen (twee adressen voor één pagina).
  Een doorverwijzing met 308 (een browser bewaart die, en na 1 juli klopt hij niet meer).
  Een lege kaart Programma met een zin (de kaart zegt dan iets wat altijd waar is).
