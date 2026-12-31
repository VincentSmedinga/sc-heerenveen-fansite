# Een te hoge rij van de header blijft niet staan

- **Datum:** 30 december 2026
- **Besluit:** is de rij die bij het scrollen zou blijven staan hoger dan een vijfde van de hoogte van het venster, dan scrolt ze weg met de rest van de header (#2957).
  Schild en woordmerk houden hun grote maat, en de balken eronder staan bovenaan het venster.
  Het script van de header meet de rij tegen `100svh`, dat niet verandert met de balk van een mobiele browser.
- **Waarom:** wordt de tekst groter zonder dat de media queries het merken, dan hield de rij tot 40% van het scherm bezet (320 × 640, `html` op 200%).
  Met de tekstinstelling van de browser blijft de rij ruim onder de grens.
- **Nadeel:** wie zo vergroot, heeft het schild en de knoppen na het scrollen niet meer in beeld.
  Zonder JavaScript verandert er niets.
- **Alternatieven:** een lagere rij met alleen het schild (een tweede vorm van de header, die op 320 pixels nog niet naast de knoppen past en toch dezelfde meting nodig heeft); alleen de balk "Op deze pagina" laten staan op elk scherm (dan is de rij ook weg waar ze niet in de weg zit); alleen een media query op de hoogte (die ziet dit vergroten niet).
- **Later:** zie _Zonder JavaScript blijft de bovenste rij van de header niet staan_ (30 december 2026): zonder JavaScript scrolt de rij nu altijd weg.
