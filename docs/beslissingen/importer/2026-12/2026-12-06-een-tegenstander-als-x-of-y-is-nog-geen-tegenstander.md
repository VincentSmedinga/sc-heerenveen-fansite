# Een tegenstander als "X of Y" is nog geen tegenstander

- **Datum:** 6 december 2026
- **Besluit:** een tegenstander die twee clubs noemt met `of` ertussen, zoals `[[Excelsior '31]] of [[N.E.C.]]`, is een fout van de reader (#1979).
  Zo'n wedstrijd heeft geen score, dus de import laat hem weg met een waarschuwing.
  Een clubnaam met "of" in de naam zelf, zonder twee links, blijft een naam.
- **Waarom:** een wedstrijd heeft één club nodig (`matches.club_id` is verplicht).
  Anders koppelt de import de wedstrijd aan de eerste club van de twee.
  Tot Wikipedia één club noemt, laat de import de wedstrijd weg.
- **Alternatieven:** "X of Y" als tekst tonen, met een wedstrijd zonder club (dat raakt 28 bestanden en komt in #1980).
- **Later:** zie _Een wedstrijd met twee mogelijke tegenstanders bewaren we in een eigen tabel, niet in `matches`_ (14 december 2026): zo'n wedstrijd zonder score is sindsdien een aankondiging, zonder waarschuwing.
