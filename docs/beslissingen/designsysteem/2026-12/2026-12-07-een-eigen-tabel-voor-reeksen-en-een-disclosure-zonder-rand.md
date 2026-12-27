# Een eigen tabel voor reeksen, en een `Disclosure` zonder rand

- **Datum:** 7 december 2026
- **Besluit:** een eigen tabel voor reeksen in het designsysteem, `StreakTable`, en een vorm van `Disclosure` zonder rand, `appearance="plain"` (#2012).
  - **De tabel:** twee kolommen, met het getal voorop en de periode als rijkop (`th scope="row"`).
    Het bijschrift en de koppen van de kolommen zijn er alleen voor een schermlezer.
    Het getal is vet, in de kleur van de koppen en in de maat van een klein getal (`--hf-figure-font-size`).
  - **Wat bij de kop van de rij hoort:** alleen de periode en het label, zoals een `Tag` met de toon `open`.
    De grijze regel en de vrije inhoud staan in een tweede rij van dezelfde reeks, en het getal beslaat beide rijen (`rowspan`).
    Elke reeks is een eigen `tbody`, met de dunne lijn erboven.
    In de toegankelijkheidsboom van Chrome heeft de rijkop alleen de periode en "Loopt nog" als naam, zonder de grijze regel of de knop.
  - **Grote tekst:** een woord dat langer is dan de kolom, breekt als laatste uitweg midden in het woord.
    De kolom van het getal is zo breed als het breedste getal.
    Zo blijven de twee kolommen bij 200% tekst op 320 en 390 pixels naast elkaar staan, zonder dat de tabel schuift.
  - **De `Disclosure` zonder rand:** geen rand en geen ruimte opzij, en de pijl direct achter de tekst.
    De samenvatting heeft de maat van kleine tekst, als een rustige regel onder de tekst waar hij bij hoort.
    Het doel blijft zo hoog als bij de vorm met rand.
- **Waarom:** `DataTable` heeft de rijkop altijd in de eerste kolom en toont altijd de koppen.
  De kaart Zegereeksen (#2013) heeft het getal voorop en geen zichtbare koppen.
  Een optie in `DataTable` voor beide zou een groot component nog ingewikkelder maken voor één kaart.
  Met een tweede rij noemt een schermlezer bij het getal alleen de periode, niet de knop eronder.
- **Alternatieven:** `DataTable` uitbreiden met verborgen koppen en een rijkop in een andere kolom; de periode in de eerste kolom zetten en het getal erachter; een `details` met eigen opmaak op de site; de grijze regel en de knop in de rijkop zelf, verborgen voor de naam met `aria-labelledby` (een `th` krijgt zijn naam van zijn inhoud, en niet elke schermlezer volgt dat); de samenvatting in de maat van gewone tekst.
- **Later:** zie _Een smalle tabel van reeksen houdt geen ruimte aan de buitenkant_ (8 december 2026, #2016): in een smalle tabel gaat de ruimte aan de buitenkant naar de kop, zodat een woord eerst met een koppelteken breekt.
- **Later:** sinds 28 december 2026 heeft een tabel van reeksen onder haar eigen kop geen lijn boven de eerste rij; zie _Een lijst onder haar eigen kop of term begint zonder lijn_ (#2799).
