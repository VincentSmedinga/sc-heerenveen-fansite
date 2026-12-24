# Een veld kan "niet verplicht" weglaten, en de wedstrijdschermen doen dat

- **Datum:** 2 november 2026
- **Besluit:** `Field`, `RadioGroup` en een kolom van `InputTable` hebben de eigenschap `hideOptional`.
  Die laat "(niet verplicht)" weg uit het label van wat niet verplicht is.
  - Het veld houdt zijn `required`, of het ontbreken ervan.
    Een schermlezer en de browser zeggen dus nog wat ze zeiden.
  - Zonder `hideOptional` verandert niets, dus alle andere formulieren blijven zoals ze zijn.
  - De wedstrijdschermen van het beheer gebruiken het overal.
- **Waarom:** een redacteur komt vaker en leert hoe het werkt, en in een formulier waar bijna alles leeg mag, herhaalt het woord zich in elk label.
  De projecteigenaar vroeg om schermen die korter en rustiger zijn (#615).
  Wat verplicht is, blijft verplicht voor HTML; alleen het woord verdwijnt.
- **Nadeel:** het scherm zegt niet meer welk veld leeg mag.
  De foutmelding zegt wat ontbreekt.
- **Alternatieven:** "(verplicht)" bij wat moet; dat draait de gewone staat om, en verandert elk formulier.
  Het woord overal weghalen; de publieke formulieren zijn voor lezers die het woord helpt.
