# De stap `spelers` voegt een verouderde rij samen met de speler van de gekozen schrijfwijze

- **Datum:** 8 november 2026
- **Besluit:** na het aanmaken van de spelers voegt de stap `spelers` (`mergeStaleOldSitePlayers` in `apps/importer/src/old-site-players.ts`) een verouderde rij samen met de rij van de gekozen schrijfwijze, en haalt de verouderde rij weg.
  - **Wanneer een rij verouderd is:** hij is van hetzelfde seizoen, heeft de bron `verslag` en alleen een naam (geen Wikipedia-pagina, geen persoon), en zijn naam is precies een sleutel van `oldSiteNameCorrections` waarvan de gekozen schrijfwijze in dat seizoen ook een rij heeft.
    Elke andere rij blijft zoals hij is: een andere naam, een andere bron, een rij met een pagina of een persoon.
  - **Wat er gebeurt:** de doelpunten, de opstellingen en de cijfers van het seizoen van de verouderde rij gaan naar de andere rij.
    Heeft de andere rij die wedstrijd of die competitie al, dan blijft die zijn eigen gegevens houden, en gaat het gegeven van de verouderde rij weg met die rij.
    Het aantal samengevoegde rijen staat bij de gewijzigde rijen in het overzicht van de stap, met een regel per rij.
    Een tweede run vindt niets meer.
    **Later:** sinds 10 november 2026 gaan ook de verschillen in de seizoenscijfers (`player_stat_differences`) mee, en het samenvoegen staat in `mergePlayerInto` in `@fansite/db/person-merge`.
    Een eigen rij waarvan de oude naam alleen in accenten verschilt, krijgt de gekozen schrijfwijze; zie _De import voegt de personen samen die de projecteigenaar als één persoon aanwees_.
  - **Rijen van Wikipedia onder de oude schrijfwijze blijven staan:** bij Lee-Roy Echteld en Igor Kornejev is de rij van de selectie de verouderde, en de rij van de oude fansite de gekozen.
    Samenvoegen zou de gegevens van Wikipedia kwijtraken, en de selectie zet die rij elke run terug.
    De projecteigenaar hernoemt ze met de hand.
    **Later:** voor Igor Kornejev en de drie andere spelers van 10 november 2026 doet de import dat zelf; zie _De vier spelers die de projecteigenaar koos, staan onder zijn spelling_.
- **Waarom:** de import voegde alleen toe, dus een rij van vóór de lijst met schrijfwijzen bleef naast de goede staan en een speler stond twee keer op de selectie van een seizoen (acceptatie, `Ger Schaap` en `Gerrie Schaap`).
  De rij is door deze stap zelf gemaakt en bevat niets dan een naam, dus er gaat niets verloren.
- **Alternatieven:** een eenmalige opdracht (het volgende geval, een nieuwe schrijfwijze in de lijst, vraagt weer om een opdracht); alle verouderde rijen samenvoegen, ook van Wikipedia (verlies van pagina, rugnummer en cijfers); niets doen en de projecteigenaar de rijen laten weghalen (de lijst is lang, en de fout komt bij elke nieuwe schrijfwijze terug).
- **Later:** zie _De importer past een datum in dezelfde ronde aan, houdt één speler per persoon en laat gekoppelde doelpunten staan_ (24 november 2026): een rij met een persoon zonder artikel en niet van de redactie wordt ook samengevoegd, en een rij met bron `verslag` waarvan de oude naam een omzetting uit de lijst is, wordt hernoemd in plaats van samengevoegd.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
- **Later:** sinds 31 december 2026 hernoemt de stap `schrijfwijzen` de rijen van Lee-Roy Echteld zelf naar Leeroy Echteld, dus met de hand hoeft dat niet; zie _Leeroy Echteld en Ali Elkhattabi krijgen de gekozen schrijfwijze, ook in de opgeslagen kopieën_.
