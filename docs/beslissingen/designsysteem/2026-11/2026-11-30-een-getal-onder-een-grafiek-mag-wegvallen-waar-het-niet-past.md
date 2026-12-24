# Een getal onder een grafiek mag wegvallen waar het niet past

- **Datum:** 30 november 2026
- **Besluit:** een eigen label van `BarChart` met `optional` verdwijnt waar de grafiek te smal is voor alle (#1784).
  - De grafiek toont ze allemaal als ze naast elkaar passen, en anders om de twee, vier of acht, vanaf het eerste.
    Het eerste staat er dus altijd, en een bredere grafiek houdt elk getal van een smallere.
  - De server rekent per label uit vanaf welke breedte van de grafiek het past (`axisLabelWidths`), uit de plekken en het aantal tekens.
    CSS toont het vanaf die breedte met een container query op 12, 18, 24 of 26 rem, dus ook grotere tekst telt mee.
  - Het eerste en het laatste optionele label reiken hoogstens 1,35 em voorbij hun streepje naar het einde van de grafiek.
    Met meer letterruimte groeien ze zo naar binnen en blijven ze in de kaart.
  - De jaren onder de grafiek van de toeschouwers op de pagina van een club zijn optioneel.
- **Waarom:** op een telefoon liepen de jaren in elkaar, en hoeveel er passen, hangt af van de breedte van de kaart en de maat van de tekst.
- **Nadeel:** de breedtes zijn trapsgewijs.
  Net onder een stap staan er soms minder jaren dan er zouden passen.
  Met de tekstafstanden van WCAG 1.4.12 blijft op sommige breedtes minder dan 8 pixels tussen twee jaren, zonder dat ze elkaar raken.
- **Alternatieven:** de pagina minder jaren laten kiezen (dan staan er ook op een brede kaart minder); in de browser meten met JavaScript (de grafiek komt van de server); een precieze breedte per label met een rekentruc in CSS (moeilijk te lezen).
- **Later:** sinds 10 december 2026 zijn er meer stappen, van 8 tot 48 rem, telt de breedte van een tekst de letterafstand van WCAG 1.4.12 mee en staat er minstens 6 pixels tussen twee getallen (#1794); zie _Bij weinig ruimte toont een grafiek minder getallen onder de as_.
  Om de twee, vier of acht vanaf het eerste, en de 1,35 em van het eerste en het laatste label blijven gelden.
