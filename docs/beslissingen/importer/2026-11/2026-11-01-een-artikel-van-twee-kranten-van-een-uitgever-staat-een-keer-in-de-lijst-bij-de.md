# Een artikel van twee kranten van één uitgever staat één keer in de lijst, bij de lokale krant

- **Datum:** 1 november 2026
- **Besluit:** twee bronnen van één uitgever die hetzelfde artikel geven onder één artikelcode, tonen de lijsten één keer, onder de naam van de lokale krant.
  - **De eigenschappen:** `sources.publisher` (tekst, leeg als er geen is) en `sources.local` (waar of onwaar, standaard onwaar), met de migratie `0029_add_source_publisher` en in het register (`realSources`).
    Het Algemeen Dagblad en De Gelderlander hebben `publisher` `dpg-media`, en De Gelderlander is `local`.
    De andere bronnen hebben geen `publisher`.
  - **Wat we vergeleken:** op 1 november 2026 lazen we de feeds van de Leeuwarder Courant en De Telegraaf (Mediahuis) één keer, alleen gelezen: 50 berichten per feed, met geen enkele gelijke artikelcode en geen gelijke kop.
    Zij krijgen dus geen `publisher` en geen regel voor een sleutel; delen ze later wel een code, dan is dat een nieuw issue.
    **Later:** zie _Mediahuis krijgt één uitgever, met een sleutel uit de kop en de dag_ (27 november 2026): de kranten van Mediahuis hebben nu een `publisher`.
  - **Eén bericht per uitgever en sleutel:** op `/nieuws` zonder keuze van een bron, op de homepage en in de zoekresultaten staat van bronnen met dezelfde `publisher` onder dezelfde `thread_key` één bericht.
    Elke bron brengt haar nieuwste bericht van het verhaal dat niet verborgen is naar voren.
    Wint de bron met `local`; zijn er twee lokale bronnen of geen, dan het bericht met de vroegste `published_at`, en bij dezelfde tijd het laagste `id`.
    De naam, de link, de tijd en de betaalmuur zijn die van de winnaar.
  - **Het filter per bron blijft volledig:** met `?bron=…` toont de lijst alles wat die bron zelf heeft, ook wat de lokale krant anders zou vervangen.
    Het aantal en de pagina's volgen de lijst die de bezoeker ziet.
  - **De winnaar valt weg:** is het bericht van de winnaar verborgen, of heeft zijn bron het nooit in de feed gehad, dan toont de lijst dat van de andere bron.
    Een bericht dat uit de feed verdwijnt, blijft in de database en blijft dus winnen.
  - **Relevantie:** het verhaal is te zien als een van zijn berichten `relevant` is, bij welke bron ook, en de kop van de winnaar is wat de bezoeker ziet.
  - **Nooit over uitgevers heen:** bronnen van verschillende uitgevers, en bronnen zonder `publisher`, worden niet samengevoegd, ook niet bij dezelfde kop.
  - **Eén plek:** de regel staat in `isShownOnce` in `packages/db/src/queries.ts`, aangeroepen door `isShown` met `merge`; de oudere berichten blijven bewaard.
- **Waarom:** het verslag van N.E.C. – sc Heerenveen stond twee keer op `/nieuws`, met dezelfde kop, tijd, intro en schrijver, in het Algemeen Dagblad en in De Gelderlander (gecontroleerd op 1 november 2026).
  De lokale krant staat het dichtst bij het nieuws, en zo is de keuze elke keer dezelfde.
  Een eigenschap bij de bron, in plaats van een regel in de code, laat een volgende uitgever erbij komen zonder de site aan te raken.
- **Nadeel:** de query zoekt voor elk bericht met een sleutel bij een bron met een `publisher` ook in de berichten van de andere bronnen van die uitgever (nog twee `exists`).
  De index op `source_id` en `thread_key` houdt dat klein, want het zijn er hoogstens een paar per uitgever.
  Twee verschillende artikelen over dezelfde wedstrijd, met een andere code, blijven twee berichten.
- **Alternatieven:** samenvoegen op de kop (twee verschillende artikelen met bijna dezelfde kop zouden verdwijnen).
  De landelijke krant laten winnen (het nieuws staat dan minder dicht bij de lezer).
  Een instelling per wedstrijd om te kiezen welke krant lokaal is (meer werk voor één wedstrijd, en niet nodig voor het eerste geval).
  De oudere versies verwijderen (de importer verwijdert geen berichten).
- **Later:** zie _Een regionale krant wint alleen bij een club uit haar regio_ (17 november 2026).
  De bron met `local` gaat niet meer altijd voor: ze wint alleen als de kop een club noemt die ze volgt, en anders wint de bron die niet regionaal is.
  "De landelijke krant laten winnen" is daarmee het antwoord voor een artikel over een andere club.
- **Later:** zie _Bij Mediahuis gaat de Leeuwarder Courant voor_ (27 november 2026): een `local` bron die elk verhaal volgt, wint altijd.
