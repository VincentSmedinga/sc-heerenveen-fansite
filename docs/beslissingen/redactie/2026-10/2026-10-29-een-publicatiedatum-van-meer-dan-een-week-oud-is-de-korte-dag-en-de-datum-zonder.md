# Een publicatiedatum van meer dan een week oud is de korte dag en de datum, zonder tijd

- **Datum:** 29 oktober 2026
- **Besluit:** een publicatiedatum van meer dan zeven dagen oud toont de korte dag en de datum, zonder tijd: "wo 21 okt", met het jaar bij een ander jaar: "di 14 okt 2025".
  Wat binnen de zeven dagen valt, blijft de korte dag en de tijd.
  Dit geldt voor het nieuws, de afleveringen, de discussies en de dag van een artikel in een lijst.
  Wedstrijden houden hun notatie en hun aanvangstijd.
  Het jaar heeft altijd vier cijfers, ook in de strook onder een kaart op een afbeelding ("28 okt 2026", zonder weekdag).
- **Waarom:** na een week is het uur van een bericht niet meer van belang, en de dag van de week zegt meer over wanneer het was dan de datum alleen.
  De oude fansite deed het zo.
  De reden om geen weekdag na een week te tonen was dat "wo" twee woensdagen kan zijn, maar met de datum erbij is dat niet meer dubbelzinnig.
- **Waarom vier cijfers:** "28 okt 26" is te lezen als een tijd of als twee dagnummers, en een apostrof ("’26") vraagt eigen code en een uitleg voor een schermlezer.
  Duidelijkheid gaat voor kortheid.
- **Hoe:** `news.ts` heeft één functie, `formatDayAndDate`, voor de korte dag en de datum; `formatNewsTime`, `formatEpisodeTime`, `formatDiscussionTime` en `formatArticleDay` gebruiken die.
  De kolom van `NewsItem` is 4,5 rem breed in plaats van 4 rem, want de breedste dag met datum, "ma 10 mei", is 68 pixels op de maat van Meta en de kolom van 4 rem is 64 pixels.
  Staat er een jaar bij, dan breekt de tekst na de datum en komt het jaar op een tweede regel.
  Het beheer van berichten gebruikt dezelfde functie, dus ook daar staat bij een oud bericht geen tijd meer.
  `formatVersionTime` en de lange datum van een artikel blijven zoals ze waren.
- **Alternatieven:** de datum en de tijd houden (de tijd is na een week ruis).
  Alleen de datum (zegt minder over wanneer het was).
  Een relatieve tijd als "3 weken geleden" (klopt niet meer in een pagina uit het geheugen en een schermlezer leest hem minder gemakkelijk).
- **Later:** een gespeelde wedstrijd staat sinds 13 december 2026 zonder dag van de week en altijd met haar jaartal (zie _Een gespeelde wedstrijd toont de dag van de week alleen in de kop van haar eigen pagina_ en _Een gespeelde wedstrijd heeft altijd haar jaartal_).
  Wat nog komt, houdt zijn notatie.
- **Later:** zie _De afbeelding van een kaart heeft onder de kaart een blauwe balk_ (`redactie/`, 1 januari 2027): de strook is nu een balk, met de datum in dezelfde vorm.
