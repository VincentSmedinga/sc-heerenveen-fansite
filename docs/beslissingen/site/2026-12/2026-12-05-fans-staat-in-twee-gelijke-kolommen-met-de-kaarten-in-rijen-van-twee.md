# `/fans` staat in twee gelijke kolommen, met de kaarten in rijen van twee

- **Datum:** 5 december 2026
- **Besluit:** `/fans` gebruikt op een breed scherm het patroon met twee gelijke kolommen (`Page.Main` met `areas` en `columns="equal"`), zoals Wedstrijden (#1948).
  De kop, de intro, de meldingen en de regel met de schermnaam staan over de hele breedte, en de links naar de spelregels en de privacy onder de kolommen ook.
  De kaarten houden hun volgorde en staan in rijen van twee, elk in een eigen cel van het raster: de eerste links, de tweede rechts, en zo verder.
  Een oneven laatste kaart staat links, en de rechterhelft van die rij blijft leeg.
  Zolang een spel aan staat, staat de kaart om in te loggen in een eigen rij, links, zodat de spellen voor en na het inloggen op dezelfde plek staan.
  De cellen zijn geen oriëntatiepunten.
  De subpagina's van Fans houden hun brede kolom met een zijkolom.
- **Waarom:** in de smalle kolom van 38 rem kregen de kaarten van de spellen op een breed scherm weinig ruimte, terwijl naast de pagina ruimte over was.
  In twee gelijke kolommen krijgt elke kaart de breedte van een kolom op Wedstrijden.
  Rijen van twee blijven in evenwicht als een spel uit staat, en op een telefoon blijft de volgorde zoals ze was.
  Met elke kaart in een eigen cel is de ruimte tussen de kaarten overal die van het raster, 2 rem, zonder een kolom eromheen.
  Stond de kaart om in te loggen naast Prognose, dan schoven alle spellen na het inloggen een plek op.
  De subpagina's hebben een formulier of een lange lijst, en die hebben de brede kolom nodig.
- **Alternatieven:** vaste kolommen, met Prognose en Uitblinker links en Fjouwer en Fantest rechts (dan kan een kolom leeg blijven als spellen uit staan); de kaarten om en om links en rechts over de hele breedte met `CardColumns` (dan laat een korte kaart een gat onder zich); ook de subpagina's in twee gelijke kolommen (dat verandert het goedgekeurde ontwerp van vijf pagina's); de eerste helft links en de rest rechts, in een cel per kolom (dan staan de kaarten in een kolom 1 rem uit elkaar, en 2 rem tussen de helften); een oneven laatste kaart over de hele breedte (dan is een enkele kaart zo breed als de pagina); de kaart om in te loggen in de rij met de spellen (dan wisselen de spellen na het inloggen van kolom); de kaart om in te loggen over de hele breedte (dan is het formulier zo breed als de pagina).
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de spellen kunnen niet meer uit staan.
  De kaart om in te loggen staat altijd in een eigen rij.
- **Later:** zie _Fans toont per spel een statuskaart, en een bezoeker per spel een rij met de kaart "In cijfers"_ (21 december 2026, #2271): de regel met de schermnaam is weg, en een bezoeker ziet per spel een rij met twee kaarten.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _Op een middelbreed scherm staan twee kolommen in gelijke helften_ (30 december 2026, #2937):
  van 52 tot 66 rem hebben ook de subpagina’s twee even brede kolommen.
