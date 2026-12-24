# Wat de redactie opslaat, staat binnen vijf minuten op de site, of binnen een uur

- **Datum:** 2 november 2026
- **Besluit:** de teksten in het beheer die zeggen wanneer een wijziging op de site staat, zijn "binnen vijf minuten" voor een wedstrijd van het huidige seizoen en "binnen een uur" voor een eerder seizoen (#615).
  De woorden komen uit de perioden waarvoor de site de gegevens bewaart (`currentSeasonPeriod` en `pastSeasonPeriod` in `matches.ts`), dus ze volgen die als ze veranderen.
- **Waarom:** "meteen" klopte niet.
  De site bewaart de gegevens van het huidige seizoen vijf minuten en die van een eerder seizoen een uur.
- **Nadeel:** de tekst noemt het ergste geval, en een bezoeker kan de wijziging eerder zien.
- **Alternatieven:** de gegevens van het seizoen vers laden bij het opslaan; dat vraagt een nieuwe manier om de cache van de publieke pagina's te legen, en het issue vroeg er niet om.
  Een vaste tekst; dan klopt hij niet meer als een periode verandert.
