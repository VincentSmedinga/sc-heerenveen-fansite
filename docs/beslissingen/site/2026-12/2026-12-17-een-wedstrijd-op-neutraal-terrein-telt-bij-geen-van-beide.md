# Een wedstrijd op neutraal terrein telt bij geen van beide

- **Datum:** 17 december 2026
- **Besluit:** een wedstrijd heeft een eigen kenmerk `neutral` (#1855).
  `home` blijft de volgorde van de clubs in de bron, voor de uitslag en de voorspellingen.
  Een wedstrijd op neutraal terrein telt bij geen van beide, wel in het totaal, in lijsten en bij Alles.
  - **Waar het telt:** Thuis en uit, de uitslagen tegen een club, de reeksen en laatste overwinningen, de lijsten van De nul gehouden, de keuze Thuis en Uit op de zoekpagina, het gemiddelde en het meest thuis, en de kaart met toeschouwers.
    Eén plek beslist: `isAtHome` en `isAway` in `@fansite/db/venue`.
  - **Wat er staat:** "op neutraal terrein tegen X" waar een regel zegt waar we speelden; "neutraal terrein" waar na de ronde alleen thuis of uit kan volgen; "tegen" in de kaarten van alle seizoenen; "(n)" in de tabellen van de redactie, met "op neutraal terrein" voor een schermlezer.
    `ShortMatch` heeft de waarde neutraal: "FC Twente neutraal 1–0".
    De regel van de hele wedstrijd blijft zoals hij was: de clubs in de volgorde van de bron, en het stadion zegt waar.
  - **Redactie:** het formulier van een wedstrijd heeft het vakje "Gespeeld op neutraal terrein", bij de gegevens.
    De import verandert een door de redactie gezette waarde nooit, en wie de invoer weghaalt, krijgt de waarde van de import terug.
- **Waarom:** de volgorde van de uitslag en de voorspellingen klopt al; alleen de telling van thuis en uit was fout.
  Een finale in De Kuip is niet thuis en niet uit, en een wedstrijd weglaten uit het totaal klopt niet met de uitslag.
- **Alternatieven:** `home` op drie waarden zetten (verbreekt elke plek met een waar of onwaar); de wedstrijd alleen uit de cijfers weglaten (en dan ook uit Alles); bij thuis laten staan (de fout van nu); een derde kolom (meer plekken om te bouwen voor vier wedstrijden).
- **Later:** zie _Neutraal is een eigen rij of een eigen deel van de balk, in plaats van een zin_ (30 december 2026): Thuis en uit en de uitslagen tegen een club tonen deze wedstrijden als Neutraal.
  De telling bij Thuis en Uit blijft zoals ze was.
