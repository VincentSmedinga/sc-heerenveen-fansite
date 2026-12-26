# Een donutdiagram is een eigen onderdeel in SVG, met een positieve en een negatieve kleur

- **Datum:** 26 oktober 2026
- **Besluit:** het designsysteem krijgt `DonutChart`: een ring van plakken, getekend als SVG in onze eigen code, met het totaal in het gat en bij elke plak de naam en de waarde als tekst.
  Een waarde van nul krijgt geen plak en geen tekst; een diagram zonder waarden toont een lege ring met een nul.
  Meer diagrammen naast elkaar staan in een `DonutChart.Group`.
- **Waarom:** de kaart Doelpunten per kwartier (#344) vraagt twee taartdiagrammen, en een grafiekbibliotheek is een dependency en laadt of berekent meer dan twee ringen nodig hebben.
  Een ring met een totaal in het gat leest beter dan een volle taart: het getal staat op de plek waar het oog heen gaat, en de plakken zijn dunner, dus de verschillen in hoek vallen beter op.
  De vorm is de keuze van de Builder, voorgelegd aan de projecteigenaar in Storybook; een taart zonder gat of een donut zonder getal is een kleine wijziging van `ring` in `geometry.ts` en de regel voor het totaal in `donut-chart.css`.
- **Hoe:**
  - De plakken lopen met de klok mee vanaf boven, in de volgorde van de gegevens, zoals een wijzerplaat.
  - De kleur komt uit de bestaande uitkomsttokens, gekozen met de eigenschap `tone`: `positive` is `--hf-colour-outcome-win` en `negative` is `--hf-colour-outcome-loss`.
    Het onderdeel kent geen voetbal: de pagina bepaalt welke getallen positief zijn, en `/wedstrijden` kiest `positive` voor de doelpunten voor en `negative` voor de tegendoelpunten.
    Er komen geen nieuwe tokens bij.
  - De plakken lopen op van 70% van de kleur naar de volle kleur, in de volgorde van de plakken.
    70% is het zwakste dat nog 3:1 haalt op het vlak van de kaart: 3,39:1 voor het groen en 4,22:1 voor het rood in licht, 4,81:1 en 4,43:1 in donker.
  - Het verschil tussen twee buurplakken is kleiner dan 3:1.
    Een rand in de kleur van het vlak, van 3 eenheden van de tekening, scheidt ze, en elke plak heeft zijn eigen tekst.
    Niemand hoeft een kleur te zien om een plak te lezen.
  - De tekening is 320 bij 300 eenheden en schaalt met de breedte van het diagram.
    De teksten zijn HTML, met een vaste grootte in rem, en staan in procenten van de tekening om de ring.
    Zo blijven ze op een telefoon even groot als de tekst van de pagina, en volgen ze het tekstformaat van de bezoeker.
  - Staan twee teksten minder dan 40 graden van elkaar, dan schuiven ze uit elkaar en loopt er een streepje van de plak naar de tekst (`spreadAngles` in `geometry.ts`).
  - Diagrammen staan naast elkaar zolang elk 10 rem breed kan zijn, en anders onder elkaar (`repeat(auto-fit, minmax(min(10rem, 100%), 1fr))`): de breedte van de plek telt, niet die van het scherm.
  - Het diagram heeft `aria-hidden="true"` en geen eigen beschrijving: het is een plaatje van getallen, en dezelfde getallen staan in een `DataTable` ernaast.
  - Er is geen beweging en geen hover.
    In forced colors krijgen alle plakken één kleur en doet de rand het werk.
- **Nadeel:** de teksten zijn geen onderdeel van de SVG, dus een diagram dat je als plaatje bewaart, heeft ze niet.
  Zes plakken in een ring van een kolom van 31 rem zijn klein: de ring is ongeveer 110 pixels breed.
- **Alternatieven:** een taart zonder gat (meer oppervlak, maar geen plek voor het totaal); het getal in de plak zelf (kleine plakken van één doelpunt zijn te smal); een legenda onder het diagram (de koppeling loopt dan alleen via de kleur); zes of twaalf nieuwe kleurtokens voor de plakken (veel om bij te houden, en toch geen 3:1 tussen buren); de teksten als SVG-tekst (die schaalt mee en wordt op een telefoon te klein); een grafiekbibliotheek (het issue sluit die uit).
- **Later:** zie _De scheiding in een ring is een lichte omlijning, in licht en in donker_.
  De lijn tussen de plakken is niet meer de kleur van het vlak maar een eigen rol, `--hf-colour-border-chart-slice`; de rest blijft.
- **Later:** zie _Een donutdiagram heeft een plak per uitslag, en de tabel is de legenda_ (2 november 2026).
  Elke plak kan een eigen kleur hebben, ook het grijs van een gelijkspel, en de tekst rond de ring kan ontbreken; de tekst bij elke plak geldt nu alleen voor een diagram met `labels`, dat de standaard blijft.
- **Later:** zie _Twee donutdiagrammen in één groep zijn zo groot als hun totaal, met de prop `scaled`_ (19 november 2026): de diagrammen van een groep zijn niet meer altijd even groot.
- **Later:** sinds 30 november 2026 staat rond de ring alleen de waarde, tot en met 18 plakken (#1769).
  Zie _Een donut toont rond de ring alleen de waarden_.
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ (26 december 2026, #2617): `DonutChart` bestaat niet meer.
