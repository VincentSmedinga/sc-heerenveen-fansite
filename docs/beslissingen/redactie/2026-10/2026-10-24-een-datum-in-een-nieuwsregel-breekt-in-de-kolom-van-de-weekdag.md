# Een datum in een nieuwsregel breekt in de kolom van de weekdag

- **Datum:** 24 oktober 2026
- **Besluit:** de kolom met de dag of de datum en de tijd blijft 4 rem breed.
  Een datum met een tijd, zoals "14 okt 14:05", past niet naast elkaar in die kolom: de tijd komt op een tweede regel, onder de datum.
- **Waarom:** een kolom die breed genoeg is voor "28 mei 20:08" (87 pixels op de maat van Meta) geeft de weekdagen veel lucht naast de kop, terwijl de meeste regels een weekdag hebben.
  Nu beginnen de koppen op elke regel op dezelfde plek, ook als de ene regel een weekdag heeft en de andere een datum, en het breken gaat vanzelf, zonder extra opmaak in de tekst.
- **Hoe:** in `news-item.css` is `grid-template-columns` nu `4rem minmax(0, 1fr)`, en de tijd heeft geen `white-space: nowrap` meer.
  Een breder lettertype of de tekstafstand van WCAG 1.4.12 kan nu ook "ma 20:08" over twee regels verdelen; de koppen blijven dan wel op één plek beginnen.
- **Alternatieven:** een bredere kolom, 5,75 rem, voor de breedste datum op één regel; dat kost elke weekdagregel ruimte.
  Of de kolom door de inhoud laten bepalen (`max-content`); dan beginnen de koppen niet op dezelfde plek.
  Of de datum en de tijd los doorgeven en onder elkaar zetten in het component; dat is een grotere wijziging van het component.
- **Later:** de kolom is 4,5 rem breed, voor de korte dag met de datum, zoals "ma 10 mei" (29 oktober 2026).
  Zie _Een publicatiedatum van meer dan een week oud is de korte dag en de datum, zonder tijd_.
