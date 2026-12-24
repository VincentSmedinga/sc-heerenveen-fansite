# De kop van een wedstrijd is laag, met een regel boven de uitslag

- **Datum:** 23 december 2026
- **Besluit:** `MatchHeader` kan met `meta` een kleine, gecentreerde regel boven de clubs tonen, en de feiten zijn optioneel (#2452).
  De kop "Wedstrijdverloop" boven de balk is alleen voor een schermlezer.
  Een kaart met een `MatchHeader` heeft boven en onder de helft van de grote ruimte (12 pixels), en de balk staat er een kleine stap onder.
  De namen staan vanaf 19 rem links en rechts met de uitslag in het midden, dus ook op een telefoon.
  Onder 40 rem staan de doelpuntenmakers onder de namen en de uitslag, elke club op de helft van de breedte.
  Daar heeft elk doelpunt een eigen regel, zonder punt erachter; vanaf 40 rem staan ze naast elkaar met een punt ertussen (#2453).
  De pil staat daar op een eigen regel onder de namen, zodat een lange pil als "Voorbeschouwing" een naam niet breekt.
  Smaller, zoals met grote tekst, staat elke club met zijn doelpunten op een eigen regel.
- **Waarom:** de opstelling komt zo op het eerste scherm.
  Met de uitslag tussen de namen is de kaart op 390 pixels ongeveer 200 pixels hoog in plaats van 263.
  In de smalle kolom van een naam braken hele namen op een telefoon over twee regels.
- **Alternatieven:** alle feiten in de kop houden; op een telefoon de clubs onder elkaar, zoals eerst; alleen achternamen (`MatchHeader` krijgt de naam als één tekst).
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): de kaart met de kop heeft boven en onder de gemiddelde ruimte (16 pixels), en de balk staat ook de gemiddelde ruimte eronder.
