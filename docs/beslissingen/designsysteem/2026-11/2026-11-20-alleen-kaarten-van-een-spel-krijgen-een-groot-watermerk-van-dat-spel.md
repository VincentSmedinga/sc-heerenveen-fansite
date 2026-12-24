# Alleen kaarten van een spel krijgen een groot watermerk van dat spel

- **Datum:** 20 november 2026
- **Besluit:** een `Card` met de prop `game` (`prognose`, `uitblinker`, `fjouwer` of `fantest`) draagt een groot, zacht watermerk van dat spel (#1492).
  - Het watermerk is een pseudo-element met een masker van SVG in `card-watermark.css`, dus zonder verzoek naar een ander adres.
    Het staat rechtsonder, is 80 procent van de breedte van de kaart, ongeveer 10 graden gekanteld en wordt afgesneden door de randen van de kaart (`overflow: clip`).
    Het neemt geen klik en geen focus, staat onder de inhoud, staat niet in de toegankelijkheidsboom en verdwijnt in geforceerde kleuren.
  - Het kleurt in een tint van het vlak waar het op staat, uit vier tokens: `--hf-colour-watermark-surface` met `-strong`, `-soft` en `-warm`.
    In licht is het een vleugje zand op wit en een iets dieper blauw op zacht en sterk.
    In donker is het een stap lichter dan de kaart.
    Een test controleert dat de tekst, de kop, de secundaire tekst en een link er 4,5:1 houden, in licht en in donker.
  - Alleen kaarten van een spel krijgen het: de kaarten van de spellen op `/fans`, op de wedstrijdpagina en op de spelerspagina.
    Kaarten voor een account, "Doe mee", "Wat komt er", de kaart Fans op de voorpagina en de vragen van de Fantest krijgen het niet.
    Een doorzichtige kaart toont het niet.
- **Waarom:** het hoofdstuk Fans mag speelser zijn dan de rest van de site, maar alleen waar het een spel is.
  Een kaart voor een account is een taak, geen spel.
  Een masker laat het icoon de kleur van het vlak volgen, in licht en in donker, zonder een tekening per thema.
- **Alternatieven:** een watermerk op elke kaart; een illustratie naast de kop; een `<svg>` als kind van de kaart (dat verandert de opbouw van de kaart met een knop voor een afbeelding, en moet apart verborgen worden voor hulptechnologie).
- **Later:** op 25 november 2026 vervangen kleine kaarten per spel de kaart Fans op de voorpagina, en die krijgen het watermerk wel, want elk is de kaart van een spel (zie _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_ in `site/`, #1645).
- **Later:** zie _Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel_ (25 november 2026, #1648).
  Het watermerk is 60 procent van de breedte, heeft de kleur van het spel in plaats van een tint van het vlak, en de Fantest heeft een nieuwe tekening.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de kaart "Wat komt er" bestaat niet meer.
  Hij stond er alleen zolang geen spel aan stond.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** sinds 21 december 2026 staat het watermerk rechtsboven en toont alleen een witte kaart het; een kaart op een ander vlak, zoals zand of blauw, en een doorzichtige kaart hebben het niet, in licht en in donker (#2314); zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_.
