# De themaschakelaar is één knop rechtsboven in de header

- **Datum:** 27 oktober 2026
- **Besluit:** de header heeft rechtsboven één schakelknop zonder tekst, met een gevulde zon in het lichte thema en een gevulde maan in het donkere.
  De knop is rond.
  In rust is hij ingehouden: alleen het pictogram, zonder rand en vulling.
  Onder de muis (alleen met een muis), ingedrukt en bij focus komen de rand en de vulling terug.
  De footer heeft geen schakelaar meer.
  De drie toestanden achter de knop blijven zoals ze waren.
- **Hoe:** de knop is het nieuwe component `ThemeButton` van het designsysteem, want de sjablonen van de site bevatten geen HTML.
  De naam is "Donker" en `aria-pressed` is waar in het donkere thema, dus een schermlezer hoort de naam en de stand.
  Het pictogram is 26 pixels in een knop van 44 bij 44 pixels.
  In rust is het pictogram blue-400 (5,3:1 in licht en 4,2:1 in donker op de header, boven de 3:1).
  Onder de muis, ingedrukt en bij `:focus-visible` is het blue-50, met een rand van blue-200 op 55% en een vulling van blue-200 op 14%.
  De overgang duurt 0,2 seconde en valt bij "minder beweging" weg.
  Onder de muis geldt alleen met `hover: hover`, zodat er na een tik op een telefoon niets blijft oplichten.
  Ingedrukt (`:active`) geldt ook op touch.
  De focusrand is blue-300, 3 pixels, met 2 pixels ruimte.
  Vier nieuwe tokens geven de kleuren: `--hf-colour-icon-on-header-quiet`, `--hf-colour-border-on-header-strong`, `--hf-colour-background-on-header-hover` en, voor de lijn boven het menu, `--hf-colour-border-on-header`.
  `ThemeToggle` van de site houdt de logica (`theme.ts`, `public/theme.js` en de sleutel `fansite-theme` veranderen niet) en tekent nu een `ThemeButton`.
  De knop is er pas na het hydrateren, dus zonder JavaScript heeft de eerste rij alleen het logo en is de HTML voor iedereen gelijk.
  De focus gaat van het logo naar de themaknop en dan naar het menu.
  Dat is ook de volgorde op het scherm: de knop staat in de eerste rij en het menu in de tweede.
- **Waarom:** de knop staat op de eerste plek waar een bezoeker hem verwacht, en wie hem zoekt hoeft niet naar de footer.
  Het menu krijgt de ruimte die de twee knoppen nodig hadden.
  Het pictogram toont het thema dat je ziet en `aria-pressed` zegt het ook; zo is de stand niet alleen aan kleur te zien.
  Het besluit van 24 oktober 2026 koos twee knoppen omdat een knop die naar het tegenovergestelde schakelt minder duidelijk zegt welk thema je ziet.
  Een schakelknop met een pictogram voor de stand en `aria-pressed` lost dat op.
- **Alternatieven:** twee knoppen in de header; die nemen de ruimte in die het menu nodig heeft.
  Of één knop waarvan het pictogram het thema toont waar je naartoe gaat (een maan in het lichte thema); dat wordt vaak verkeerd gelezen als de stand.
  Of de schakelaar ook in de footer houden; dat zijn twee plekken die gelijk moeten blijven.
  Of de knop met `SegmentedControl` bouwen; dat component is voor een keuze uit een paar opties met tekst, en blijft in het designsysteem voor andere plekken.
- **Later:** vervangt _Licht of donker: twee knoppen, drie toestanden, en een keuze gelijk aan het systeem wordt vergeten_ (24 oktober 2026) voor de plek en het aantal knoppen.
  De drie toestanden en het vergeten van een keuze gelijk aan het systeem blijven.
- **Later:** zie _Onder de muis en bij focus toont de themaknop het thema waar je naartoe gaat_ (27 oktober 2026).
  Het pictogram in rust, de naam, `aria-pressed` en de kleuren blijven; alleen onder de muis en bij focus is het pictogram dat van het andere thema.
