# De app schrijft op wat langer dan een seconde duurde

- **Datum:** 31 december 2026
- **Besluit:** de app meet het wachten op een verbinding met de database, de queries, haar eigen achterstand en de duur van verzoeken (#2986).
  Alles boven 1 seconde geeft een regel in `stderr.log`, hoogstens 30 per minuut per proces.
  De grens staat vast in de code.
  Een regel noemt tabellen uit ons schema en het eerste deel van een bekend pad, nooit een query, een foutmelding of een adres.
- **Waarom:** bij een stilval van 6 tot 9 seconden op acceptatie zei het logboek niets.
  De helft van de pagina's kwam in minder dan 0,1 seconde, dus 1 seconde is ruim.
  Een query of een pad kan een zoekterm, een inlogsleutel of een naam bevatten.
- **Alternatieven:** alleen de database meten (bij een leeg logboek blijft open of de app zelf wachtte); een grens van 3 seconden of meer (mist een kortere versie van hetzelfde); een instelbare grens (een variabele die niemand nu nodig heeft); de querytekst met vraagtekens (niet elke query geeft zijn waarden los mee).
- **Keuze bij het bouwen:** alleen woorden uit eigen lijsten komen in een regel: de soorten opdracht, de tabellen uit het schema, de bovenste mappen van `app` en de bestanden in `public`.
  Elk ander eerste deel van een pad heet `other`, want een bezoeker kan elk pad vragen.
  Een test houdt de lijst gelijk aan de mappen en bestanden.
  De verzoeken meet de app via `diagnostics_channel` van Node, zodat er niets tussen een verzoek en Next.js zit.
  Alleen de site geeft de pool een schrijver mee, dus de importer verandert niet.
