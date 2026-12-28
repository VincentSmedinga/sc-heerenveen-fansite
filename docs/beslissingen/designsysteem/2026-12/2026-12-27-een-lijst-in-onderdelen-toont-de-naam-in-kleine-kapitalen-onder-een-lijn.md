# Een lijst in onderdelen toont de naam in kleine kapitalen onder een lijn

- **Datum:** 27 december 2026
- **Besluit:** `DescriptionList stacked`, zonder `aligned`, toont elk paar als een eigen onderdeel van de kaart (#2760).
  - Boven elk paar, ook het eerste, staat een lijn van 1 pixel over de volle breedte van de kaart.
  - De naam staat in kleine kapitalen: 13 pixels, gewicht 500, letterafstand 0,05 em, in het blauw van de nummers in lijsten.
    Hij krijgt automatische koppeltekens als hij niet past.
  - Een record is een `DescriptionList.Record`: het cijfer (Atkinson, vet, 24 pixels) met zijn woord, en direct daaronder de houders.
    Alleen tussen twee houders staat een lijn, binnen de marge van de kaart.
  - `RecordList` en de variant `long` zijn weg.
- **Waarom:** zo zie je ook bij een rijke waarde waar een onderdeel begint.
  Er waren zes vormen voor een naam met een waarde, nu vier: kolommen, smalle kolommen, rijen en onderdelen.
  De lijn hoort bij de lijst, niet bij de kaart.
- **Alternatieven:** een grotere tussenkop, een ingesprongen waarde, een gekleurde band of dikke lijnen; een nieuwe variant naast `stacked` (dan blijven er twee bijna gelijke vormen); een los onderdeel voor records; een middelpunt tussen de wedstrijd en de dag van een houder (het ontwerp zet er alleen ruimte tussen).
- **Later:** sinds 27 december 2026 staat het cijfer van een record op gewicht 600; zie _Elk cijfer staat op gewicht 600, ook in tabellen en wedstrijdlijsten_ (#2768).
- **Later:** sinds 28 december 2026 heeft de eerste rij van een lijst onder die naam geen lijn als de naam een kop is; zie _Een lijst onder haar eigen kop of term begint zonder lijn_ (#2799).
