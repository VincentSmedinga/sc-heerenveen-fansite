# Wat de redactie van een speler zette, schrijft de import niet over

- **Datum:** 10 november 2026
- **Besluit:** `players.editors_fields` zegt welke velden van een speler van de redactie zijn: de naam, het rugnummer, de positie en de Wikipedia-pagina (#1022, migratie `0062_add_editors_fields_of_players`).
  - **Wie zet het:** het beheer.
    Bij een speler die de redactie toevoegt, zijn dat de naam en elk veld dat is ingevuld.
    Bij een speler die de redactie aanpast, zijn dat de velden die veranderden, ook een veld dat de redactie leegmaakte.
    De migratie zet het voor wat de redactie sinds #1020 al deed, uit de bron `redactie` en de regels `player.edit` van het logboek.
  - **Wat de import doet:** hij schrijft zo'n veld nooit, en vult de andere velden aan zoals altijd.
    Dat geldt voor de import van de selectie, van een vorige selectie en voor `storeChosenSpellings`.
    Een speler met de bron `redactie` houdt die bron, blijft in de selectie als geen lijst hem heeft, en overleeft de eerste goede lezing.
    De import van de doelpuntenmakers (#1024) en de stap `spelers` van de oude fansite veranderden een bestaande rij al niet; tests houden dat zo.
    De stap `personen` raakt alleen rijen met de bron `verslag`.
  - **De naam van de persoon:** een naam met de bron `redactie` vervangt de import nooit, ook niet met een naam uit de lijst `personNames`.
  - **Een afwijking:** leest de import een andere waarde voor zo'n veld, dan wordt dat een rij in `player_field_differences`: de speler, het seizoen, het veld, de waarde van de redactie en die van de import.
    Elke run vergelijkt alle spelers van het seizoen die hij las (`holdEditorsFields`) en bewaart het resultaat in dezelfde transactie als de selectie (`keepPlayerFieldDifferences` in `@fansite/db/player-field-differences`).
    Dezelfde afwijking komt er één keer, een afwijking met andere waarden vervangt de oude, en een afwijking die weg is sluit zichzelf.
    Een veld dat een lijst niet geeft, zegt niets en is dus geen afwijking.
    Bij een vorige selectie telt elke andere waarde van een lijst, ook als die lijst het veld anders niet had vervangen.
  - **Beslissen:** in het beheer, op `/beheer/kwaliteit/<seizoen>/spelersgegevens`, naast de spelerscijfers, met een reden en een regel in het logboek (`player.field-take-over` of `player.field-keep`).
    Overnemen geeft de speler de waarde van de import, en het veld is dan niet meer van de redactie.
    Houden laat de speler zoals hij is, en dezelfde afwijking komt niet terug zolang beide waarden gelijk blijven.
    Heeft een andere speler van het seizoen de naam of de pagina al, dan weigert het beheer het overnemen.
  - **Een naam overnemen:** de rij krijgt de naam en de achternaam als zoekterm.
    Had de persoon een naam van de redactie, dan krijgt hij de naam van de import zonder delen en zonder bron, zodat de import hem later de naam van zijn artikel kan geven.
  - **Een pagina overnemen:** de speler krijgt de persoon van die pagina als we die kennen.
    Een persoon van de redactie zonder pagina krijgt de pagina.
    Anders is de speler zonder persoon tot de volgende import de persoon van de pagina vindt.
- **Waarom:** `players.source` en `persons.name_source` zeggen alleen wie de rij of de naam maakte, niet welk veld de redactie later veranderde.
  Zonder een merkteken per veld moet de import kiezen tussen alles overschrijven en niets meer aanvullen.
  Een eigen tabel past bij _Een verschil in de cijfers van een speler staat in een eigen tabel_: `match_changes` hoort bij een wedstrijd, met een deel en een voorstel als JSON, en een speler heeft geen wedstrijd.
  De regel van zeven dagen geldt hier niet: het issue zegt dat de waarde van de redactie blijft tot de redactie beslist.
- **Alternatieven:** `match_changes` gebruiken (vraagt een wedstrijd, en zijn regel van zeven dagen neemt Wikipedia vanzelf over).
  Vier kolommen met ja of nee in plaats van één lijst (vier keer dezelfde kolom, en een vijfde veld vraagt weer een kolom).
  De velden afleiden uit het logboek bij elke run (traag, en het logboek is tekst voor mensen).
  De waarde van Wikipedia bewaren naast die van de redactie, zoals `table_goals` (dan volgt de import Wikipedia weer zodra de tabel verandert, en beslist de redactie niets).
  Een lege waarde van een lijst als afwijking tellen (de lijsten van eerdere seizoenen hebben vaak geen rugnummer, dus dat geeft bij elke speler een wijziging).
- **Later:** de pagina staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/spelersgegevens/<seizoen>` (#1305).
- **Later:** zie _De import houdt de naam van de bron bij en koppelt ook op de naam van de persoon_ (26 november 2026): de naam is geen veld van de redactie meer.
  De import schrijft de naam van de bron, maakt er geen afwijking van en toont geen openstaande afwijking over een naam.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
