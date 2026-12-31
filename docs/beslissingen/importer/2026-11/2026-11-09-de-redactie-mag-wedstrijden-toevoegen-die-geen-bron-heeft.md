# De redactie mag wedstrijden toevoegen die geen bron heeft

- **Datum:** 9 november 2026
- **Besluit:** de redactie voegt wedstrijden toe als derde bron, `redactie` (`matchDataSources`, #970), met een verplichte bronregel.
  - **De bron:** `matches.data_source` krijgt de waarde `redactie`.
    Geen import wijzigt of verwijdert zo'n rij: de import van Wikipedia en de stap `matches` van `import:old-site` raken alleen hun eigen bron, laten een wedstrijd van de redactie op dezelfde sleutel staan en melden dat.
  - **Op datum en club:** vinden ze zo'n wedstrijd met `findMatchByDate` (#968), dan vullen ze er niets aan en melden alleen een verschil in het logboek.
  - **Het formulier:** "Wedstrijd toevoegen" op de lijst van `/beheer/wedstrijden` vraagt het seizoen, de competitie, de ronde, de tegenstander (een bestaande club of een nieuwe naam, via `clubs.ts`), thuis of uit, de datum, de tijd of "tijd onbekend", de status, de uitslag en de bron.
    Het formulier weigert een wedstrijd die er al is op seizoen, competitie, club en datum met `findMatchByDate`, en een ronde die in het seizoen en de competitie al bestaat.
    Elk veld heeft een eigen fout, en een fout zonder veld krijgt de focus.
  - **Daarna:** doelpunten, gegevens en een verslag werken zoals bij elke wedstrijd.
    Het logboek heeft `match.add` (met de bron als reden) en `match.delete`.
  - **Verwijderen:** alleen een wedstrijd met de bron `redactie`, na een reden, met de doelpunten en het verslag erbij.
    Het blok is een Disclosure met een rode knop, zodat het niet één klik is.
  - **Zonder tijd:** een wedstrijd van de redactie mag, net als een van de oude fansite, een dag zonder tijd hebben (`matches_time_or_text`).
- **Waarom:** voor 1991/92 (6 van ongeveer 40 wedstrijden) en voor 2007/08 tot en met 2009/10 (de bekerwinst van 2009) is er geen bron die een import kan lezen.
  Zonder weg blijven die gaten.
- **Alternatieven:** alleen imports (de gaten blijven); wachten tot vrijwilligers Wikipedia aanvullen (kost jaren en geeft de redactie geen controle).
- **Later:** de import van Wikipedia meldt sinds 9 november 2026 geen verschil per veld meer voor een wedstrijd van de redactie die hij op datum en club vindt, maar één regel dat hij haar overslaat; zie _De import slaat een wedstrijd van de redactie over_.
  Voor 63 wedstrijden van 2007/08 tot en met 2009/10 is er sindsdien wel een bron die de import leest (#1001).
- **Later:** sinds 26 november 2026 leest de import alle wedstrijden van 2007/08; zie _De competitie van 2007/08 komt uit het programma op de pagina van de Eredivisie_ (#1676).
- **Later:** zie _Het jubileumboek beslist wat het geeft, in elk seizoen, ook over de redactie_ (30 december 2026): de stap `jubileumboek` wijzigt zo'n rij wel.
