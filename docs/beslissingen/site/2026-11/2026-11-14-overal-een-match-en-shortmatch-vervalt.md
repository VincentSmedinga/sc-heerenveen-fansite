# Overal een `Match`, en `ShortMatch` vervalt

- **Datum:** 14 november 2026
- **Besluit:** de site gebruikt overal `Match` voor een wedstrijd, ook voor een selectie, en `ShortMatch` is vervallen (#1248).
  De kaarten Records, Uitersten, De nul gehouden en Reeksen en de ontmoetingen op de pagina van een club tonen een `Match` met `status="played"`.
- **Hoe:** een kaart die wedstrijden van meer dan één competitie kan tonen, geeft `competition` alleen door bij de keuze "alle competities"; onder één competitie staat die op elke regel gelijk en blijft weg.
  `Match` krijgt geen nieuwe eigenschap.
  De regels tussen de items van een lijst en de naam boven een wedstrijd (de naam heeft de lijn erboven) staan nu in `short-line.css`, voor `Match`, `ShortStaff` en `ShortFact`.
- **Waarom:** de datum links in `ShortMatch` neemt veel ruimte en laat de regel met de clubs toch vaak afbreken; een `Match` met de clubs en de uitslag op een eigen regel kost weinig extra hoogte, en met één onderdeel hoeft de site niet meer te kiezen tussen twee.
- **Alternatieven:** een eigenschap `showCompetition` op `Match` (meer API, terwijl weglaten van `competition` hetzelfde doet); de eerste regel van `Match` aanpassen zodat de datum altijd bovenaan staat (de eigenaar wil dat later bekijken).
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026).
- **Later:** zie _De lijnen tussen rijen staan in één CSS-bestand_ in `designsysteem/` (25 november 2026): de lijnen staan nu in `row-lines.css`, en de regels voor een naam boven een wedstrijd zijn weg.
- **Later:** zie _De nul gehouden toont bij een seizoen twee lijsten, Thuis en Uit_ (7 december 2026, #2002): De nul gehouden toont geen `Match` meer, maar een korte regel met de tegenstander en de uitslag.
- **Later:** sinds 12 december 2026 is er weer een onderdeel `ShortMatch`, maar een ander: zonder datum, alleen voor gespeelde wedstrijden en voor een tabelcel.
  Zie _De korte wedstrijdregel is een eigen onderdeel, `ShortMatch`, naast `Match`_ in `designsysteem/`.
- **Later:** zie _Records van wedstrijden tonen de korte wedstrijdregel_ (27 december 2026): Records, Uitschieters en de grootste zege en nederlaag op de pagina van een club tonen geen `Match` meer.
- **Later:** zie _`Match` als de wedstrijd het onderwerp is, `ShortMatch` als hij zegt waar iets vandaan komt_ (28 december 2026): ook de lijsten van een speler, twee kaarten van Fjouwer en de lijst van de kaart Onderling tonen een `ShortMatch`.
