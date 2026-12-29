# Een opruimstap telt één keer per dag voor de mail

- **Datum:** 29 december 2026
- **Besluit:** het opruimen van accounts van fans en van berichten van bezoekers gebruikt de alerts van de import (#2863).
  Alleen de eerste run van de dag telt mee, dus na drie dagen achter elkaar gaat de mail.
  De mail krijgt alleen de code van de fout.
  Een mail aan een fan die niet aankomt, telt niet als mislukt opruimen: die probeert de import de volgende dag opnieuw.
- **Waarom:** deze stappen ruimen persoonsgegevens op en liepen tot nu toe stil vast in het logboek.
  De tekst van een databasefout kan een adres of een bericht citeren.
- **Alternatieven:** elke run tellen (de aanmeldingen gaan elk kwartier weg, dus dan komt de mail al na drie kwartier); een eigen soort mail voor opruimen.
