# Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel

- **Datum:** 25 november 2026
- **Besluit:** een kaart van een spel is wit; het watermerk en de kop hebben de kleur van het spel (#1648).
  - Het watermerk heeft in licht de stap 50 en in donker de stap 800, en is 60 procent van de breedte van de kaart.
  - Alle koppen van de kaart (`h2` tot en met `h5`) hebben in licht de stap 700 en in donker de stap 200.
    Alle andere tekst houdt zijn gewone kleur.
  - Het watermerk van de Fantest is een lijst van vier vakjes met elk een lijn ernaast, het derde aangevinkt.
  - Alleen een kaart met `game` is een kaart van een spel.
    Op de pagina's van de spellen houden de kaarten zonder `game` hun blauwe vlak: "Eerdere winnaars" en "Zo werkt het" op Uitblinker, en de kaarten met een score of uitslag op Fantest.
    Ze krijgen geen watermerk en geen gekleurde kop.
  - Eén kaart van een spel houdt het zachte vlak: de kaart van het beste seizoen op Uitblinker van het jaar (#1667), zodat ze opvalt.
    Ze heeft wel het watermerk en de koppen in de kleur van het spel.
    `Card` neemt daarom het vlak dat de pagina kiest.
    Een doorzichtige kaart heeft geen watermerk en gewone koppen.
- **Waarom:** de gekleurde vlakken maakten de site te kinderlijk, en zo herken je een spel toch aan de kleur.
  De naam, de tekening en de linktekst zeggen ook zonder kleur welk spel het is.
- **Alternatieven:** gekleurde vlakken; witte kaarten met een watermerk in de stap 100 (meer kleur in het watermerk); alleen de eerste kop kleuren (een kaart met tussenkoppen heeft dan twee kleuren koppen); `Card` bij `game` elk ander vlak laten negeren (dan kan geen kaart van een spel opvallen); ook de kaart van het beste seizoen wit (dan markeert alleen het label haar).
- **Later:** zie _Op papier staat geen tekening op de achtergrond van een kaart van een spel_ (14 december 2026, #2127).
- **Later:** zie _Van de tribune heeft een eigen spelkleur, blauwgroen_ (21 december 2026, #2275): `game` kent ook `tribune`.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _Een watermerk is hoogstens 15 rem breed_ (29 december 2026, #2892).
