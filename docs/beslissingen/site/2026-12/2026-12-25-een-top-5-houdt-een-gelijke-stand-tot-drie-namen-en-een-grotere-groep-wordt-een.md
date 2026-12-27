# Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin

- **Datum:** 25 december 2026
- **Besluit:** elke top 5 van spelers knipt op dezelfde manier, op één plek: `cutTopPlaces` in `apps/site/src/top-places.ts` (#2611).
  - Een groep die een plaats deelt en de lijst boven de vijf namen brengt, blijft staan als ze uit hoogstens drie namen bestaat.
  - Is de groep groter, dan komen haar namen er niet en eindigt de lijst met een zin, zoals "en 8 spelers met één kaart".
    Is het de eerste groep, dan is er alleen de zin, zonder "en" en zonder de regel "De top 5 van …".
  - Het geldt voor de ranglijsten van Speeltijd en Doelpunten, ook Matchwinnaars, voor hattricks en strafschoppen over alle seizoenen, Meeste seizoenen in de selectie, Doelpuntenmakers tegen een club en "Het vaakst" van Onze schutters.
  - Vaakst raak tegen volgt dezelfde regel, met vier plaatsen in plaats van vijf.
  - Een link "Alle …" die een kaart al heeft, blijft staan.
- **Waarom:** de kaart blijft kort en niemand valt er door zijn naam buiten.
- **Alternatieven:** iedereen tonen (op de kaart Kaarten van 2026/27 alle twaalf spelers met een kaart); knippen op vijf namen (dan beslist de naam of de datum wie erbij staat).
- **Later:** zie _Vier afgekapte lijsten over spelers krijgen een weg naar de rest_ (26 december 2026, #2647): Matchwinnaars van een seizoen en Vaakst raak tegen hebben de rest achter een knop.
- **Later:** zie _Meerdere doelpunten en Strafschopnemers zijn twee kaarten_ (27 december 2026, `2026-12-27-meerdere-doelpunten-en-strafschopnemers-zijn-twee-kaarten.md`).
- **Later:** Vaakst de nul tegen volgt dezelfde regel als Vaakst raak tegen (28 december 2026, #2796).
