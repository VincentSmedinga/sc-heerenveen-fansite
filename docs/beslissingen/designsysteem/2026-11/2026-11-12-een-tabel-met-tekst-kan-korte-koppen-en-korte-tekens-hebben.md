# Een tabel met tekst kan korte koppen en korte tekens hebben

- **Datum:** 12 november 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan een `abbreviation` hebben en `mark` zijn (#1163).
  - **`abbreviation`:** waar de tabel smaller is dan 44rem, toont de kop de letter, en anders het hele woord.
    Een schermlezer hoort altijd het hele woord, in een `abbr` met het woord als `title`.
    De tabel staat dan in een container, zoals een tabel met een kolom die opvouwt.
  - **`mark`:** de kop en de cellen staan in het midden.
  - **`DataTable.Mark`:** een kort teken in een cel dat een link is, zoals `2` of `?`, op de sterke vulling, en minstens 1,5rem in beide richtingen.
    Het teken is niet vet: vet in een tabel is alleen voor het kerngetal.
    `description` zegt de rest voor een schermlezer: "2 doelpunten zonder speler bij Ajax, 14 augustus".
- **Waarom:** de tabel van de kwaliteit heeft zeven kolommen met korte tekens, en op een telefoon passen alleen letters.
  Een teken van één teken is te klein als doel zonder vulling en minimale maat (WCAG 2.5.8).
- **Alternatieven:** de tabel met getallen, die alleen letters kent en geen links in een cel heeft.
  Altijd letters, ook op een breed scherm.
  Een eigen tabel in de site, die geen eigen CSS heeft.
- **Later:** een teken heeft sinds #1307 geen ruimte meer aan de zijkanten (de 1,5rem is de breedte van het doel, en de ruimte kwam er nog bij), zodat een kolom 1,5rem breed is en acht kolommen op 320 pixels passen: de tabel van de kwaliteit van wedstrijden kreeg de kolom Stadion en was daarmee 18 pixels te breed (16 november 2026).
  Een teken van twee of drie cijfers past in die 1,5rem; `e2e/admin-phone.spec.ts` controleert op 320 pixels dat de tabel met acht kolommen en getallen van twee cijfers niet breder wordt dan het scherm (16 november 2026).
  De tabel heeft sinds #2201 negen kolommen, met de kolom Plaatsen; `e2e/pages.spec.ts` controleert op 320 pixels dat de pagina niet breder wordt dan het scherm (19 december 2026).
