# Een regel van Europa per land linkt naar Zoeken in wedstrijden

- **Datum:** 15 november 2026
- **Besluit:** elke regel van de kaart "Europa per land" met een land is een link naar Zoeken in wedstrijden met dat land en Europa gekozen, zoals `/wedstrijden/zoeken?land=DE&competitie=europa`, zonder andere keuzes (#1274).
  Het adres en het aantal komen uit `matchLink` van `cijfers-search.ts`, zoals bij Per competitie, dus het aantal wedstrijden dat de zoekpagina vindt is het getal in de kolom Gespeeld.
  De naam voor een schermlezer is de landnaam, gevolgd door onzichtbare tekst: "toon de 2 wedstrijden in Europa tegen clubs uit Duitsland" (`rowLinkText`).
  De regel "Land onbekend" en een land waarvoor de zoekopdracht geen wedstrijd vindt, hebben geen link.
- **Waarom:** de kaart telt alleen Europese wedstrijden, dus alleen met `competitie=europa` klopt het aantal in de link met het getal in de regel.
  De werkbalk kan alleen Alles of Europa zijn zolang de kaart er staat, en beide geven dezelfde wedstrijden.
  Het filter heeft geen keuze "Onbekend" (#1267), en een link die niet kan filteren is erger dan geen link.
- **Alternatieven:** alleen het land (toont ook beker- en competitiewedstrijden tegen clubs uit dat land, dus de aantallen kloppen niet meer); een keuze "Onbekend" in het filter (grotere wijziging, en de redactie vult de landen aan, #1265); alleen de landnaam als naam van de link (een schermlezer weet dan niet waar de link heen gaat).
- **Later:** vervangt de zin over de link in _De kaart "Europa per land" telt de Europese wedstrijden per land van de tegenstander_.
