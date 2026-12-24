# `/fans` toont per spel dat aan staat een kaart, met wat er speelt en wat van jou is

- **Datum:** 25 november 2026
- **Besluit:** `/fans` toont een kaart per spel dat aan staat, in de volgorde Prognose, Uitblinker, Fjouwer, Fantest, in een of twee kolommen (#1646).
  Elke kaart heeft de naam, een Tag met de staat, de wedstrijd of de maand, het aantal fans, een bovenste drie van de stand en de weg naar het spel (`GameStatusCard`).
  Een ingelogde fan die mee mag doen, ziet ook wat van die fan is: de voorspelling, de vier met de punten en de plek van de laatste wedstrijd, of de score van deze maand.
  Wie nog iets te doen heeft, ziet een oranje Tag "Nog te doen" en een knop.
  Een geblokkeerd account ziet wat een bezoeker ziet.
  "Wat komt er" staat er alleen zolang geen spel aan staat.
  Een spel dat niet gelezen kan worden, valt weg en komt in het logboek.
  - **De Tag** zegt "Open tot za 16.45" (groen), "Nog te doen" (oranje), "Gesloten" (grijs) of "Nog niet open" (neutraal).
    Op de kleine kaarten van de voorpagina staat geen moment, op deze pagina wel: hier is de kaart de plek om te zien tot wanneer je kunt.
    De Fantest noemt de laatste minuut van de maand ("Open tot ma 30 nov 23.59").
  - **De korte stand** volgt de regels van de ranglijst en zet er niemand onder: wie lager staat, ziet de eigen rij niet.
  - **Aantallen:** Fjouwer telt de fans die voor deze wedstrijd hebben opgeslagen, niet wie een eerdere vier meeneemt.
    Geblokkeerde accounts tellen nergens mee.
  - **Een vier** geldt als gedaan zolang alle vier tellen, ook als hij is overgenomen.
    Een speler die niet meer in de selectie zit, telt niet; de kaart noemt hem wel.
    Zolang de selectie niet bekend is, is er geen knop.
- **Waarom:** de pagina is de plek om in één keer te zien wat er te doen is.
  Ze komt nooit in een cache, dus persoonlijke inhoud kan hier.
- **Alternatieven:** een lichtere pagina met alleen de staat, één zin en een link per spel.
- **Later:** zie _Een fan vraagt de inloglink op de pagina van het spel zelf_ (25 november 2026, #1660): de kaart "Doe mee" is de witte kaart "Inloggen".
- **Later:** zie _`/fans` staat in twee gelijke kolommen, met de kaarten in rijen van twee_ (5 december 2026): de kaarten staan niet meer in een of twee kolommen van `CardColumns`, maar in rijen van twee in het raster van de pagina.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de vier spellen staan er op elke omgeving, en "Wat komt er" bestaat niet meer.
- **Later:** zie _De Tags van de spellen van Fans schrijven de tijd met een dubbele punt_ (16 december 2026, #2169): de Tag zegt "Open tot za 16:45", en die van de Fantest "Open tot ma 30 nov 23:59".
- **Later:** zie _De spellen van Fans schrijven de hele weekdag bij de deadline_ (16 december 2026, #2170): binnen zes dagen zegt de Tag "Open tot zaterdag 16:45".
- **Later:** zie _Fans toont per spel een statuskaart, en een bezoeker per spel een rij met de kaart "In cijfers"_ (21 december 2026, #2271): met een login staat er geen stand meer op de kaarten, en de Tag staat rechtsboven.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** sinds 21 december 2026 is de weg naar het spel op elke kaart een link in een balk onderaan de kaart, in de kleur van het spel, welke tag de kaart ook heeft; de knop en het formulier zijn weg, en het watermerk staat rechtsboven (#2314); zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_ in `designsysteem/`.
