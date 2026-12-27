# De balk met links naar de kaarten volgt de pagina

- **Datum:** 28 oktober 2026
- **Besluit:** de link naar de kaart waar de bezoeker is, krijgt `aria-current="location"` en een rode streep van 3 pixels onder de tekst, en staat vooraan in de rij.
  Welke kaart dat is, bepaalt de kop die als laatste langs een lijn net onder de plakkende balk is gekomen.
  Vóór de eerste kop is er geen huidige link.
  De rij scrolt zelf (nooit de pagina), vloeiend en zonder animatie bij "minder beweging", en niet terwijl de bezoeker de rij aanraakt of de focus erin heeft.
  Het is een kleine clientcomponent in `ShortcutsRow`.
- **Waarom:** op een telefoon staan de kaarten onder elkaar en is de pagina lang.
  De bezoeker ziet zo welk deel hij leest en heeft de link naar het volgende deel bij de hand.
  Het gewicht verandert niet, zodat de rij niet verspringt als de huidige link wisselt.
  `aria-current="location"` is voor een plek op een pagina, `page` voor een pagina in het menu.
- **Hoe:** `followPage.ts` zoekt de koppen via de `href` van de links (`#stand` wijst naar het element met dat `id`) en zet er een `IntersectionObserver` op.
  De lijn ligt waar een klik op de link de kop neerzet, plus één pixel, zodat een kop na een klik meteen de huidige is.
  Dat is de ruimte die de pagina onder de balk houdt (`scroll-padding-block-start`) plus de ruimte die de kop voor zichzelf houdt (`scroll-margin-block-start`).
  Die tweede ruimte verschilt per kop, dus elke kop krijgt een eigen observer met een eigen lijn.
  Elke observer kijkt van de lijn tot het einde van de pagina.
  Zo meldt de browser ook een kop die de pagina overslaat bij een sprong, en meldt hij alleen wanneer een kop de lijn passeert.
  De component meet de pagina niet tijdens het scrollen.
  Het venster krijgt een andere maat of de tekst wordt groter: dan meet de component de lijnen opnieuw.
  Onderaan de pagina kan de laatste kaart niet tot de lijn komen, en dan passeert er geen kop meer.
  Daarom kijkt één controle per beeld (`requestAnimationFrame`) of de pagina op de bodem is.
  Staat de kop van de laatste kaart dan in beeld, dan is de laatste link de huidige.
  Een klik op een link maakt die link de huidige, tot de bezoeker zelf weer scrolt (`wheel`, `touchstart` of een toets).
  Zo loopt de balk niet langs de kaarten die een sprong passeert.
  De streep is de onderstreping van de tekst, dus ze blijft in geforceerde kleuren.
  Ze heeft een eigen rol, `--hf-colour-accent-shortcuts`: rood-600 in licht (4,77:1 op de balk) en rood-400 in donker (5,34:1).
  Het rood van de header, `--hf-colour-accent-on-header`, haalt op de zandkleurige balk maar 2,43:1.
  Vanaf 56 rem is de balk `display: none` en luistert de component niet naar het scrollen.
- **Later:** zie _Een klik op een link in de balk komt altijd aan_ in `designsysteem/` (11 november 2026): een druk en een loslaten op dezelfde plek tellen als een klik op die link, ook als de rij of de pagina onder de aanwijzer wegschuift.
- **Alternatieven:** de huidige link vet maken (de link wordt breder en de rij verspringt).
  Een rij die niet meescrolt (de huidige link kan buiten beeld zijn).
  CSS met `scroll-target-group` en `:target-current` (geen JavaScript, maar alleen Chrome kent het nu).
  De rij die altijd op de uiterste plek scrolt, of op de dichtstbijzijnde rand: onvoorspelbaarder dan altijd vooraan.
  Een `scroll`-handler die per beeld de koppen meet: dat kost meer dan een observer.
- **Later:** vult het besluit _Een balk onder de kop voor de links naar de kaarten, alleen op een smal scherm_ (27 oktober 2026) aan: de balk kent nu een huidige plek.
- **Later:** zie _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026): het gewicht verandert nu wel.
  De huidige link staat op 700 tegen 500 voor de andere links, en de rij scrolt daarna nog altijd zo dat hij vooraan staat.
- **Later:** zie _Kaarten naast elkaar zijn samen de huidige plek in de balk_ in `designsysteem/` (27 december 2026, #2745).
  Vraagt een pagina de balk op elke breedte, dan luistert de component ook op een breed scherm naar het scrollen en kan er meer dan één link gemarkeerd zijn.
