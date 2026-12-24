# De redactie beoordeelt de verhalen van fans op `/beheer/tribune`

- **Datum:** 20 december 2026
- **Besluit:** één scherm voor de eigenaar en de redacteur, met de delen Wachtend, Op de site en Niet geplaatst (#2231).
  - **De volgorde:** wat wacht, staat met het oudste eerst.
    De andere twee delen staan met het laatste besluit eerst.
  - **De tekst die je zag:** elke knop krijgt een SHA-256 van de tekst mee.
    Past die niet meer, dan gebeurt er niets en staat de melding bij het verhaal, in het deel waar het nu staat.
  - **Wie en wanneer** leest het scherm uit het logboek (`story.approve`, `story.reject`, `story.remove`), niet uit een kolom van `supporter_stories`.
  - **Twee redacteuren:** past een besluit niet meer op de stand, dan zegt het scherm dat het al beoordeeld is.
    Hetzelfde besluit twee keer telt één keer.
  - **Een geblokkeerd account** staat niet in de wachtrij.
    Wat al beoordeeld is, blijft in de andere twee delen.
  - De lijsten hebben geen pagina's.
- **Waarom:** het logboek bewaart al wie iets deed en wanneer, dus er komt geen tweede plek voor en de privacyverklaring verandert niet.
  De hash kost geen kolom en werkt ook als een fan twee keer in dezelfde seconde iets verandert.
- **Alternatieven:** kolommen `decided_at` en `decided_by` (een tweede kopie van het logboek); het tijdstip van insturen vergelijken (dat heeft hele seconden).
- **Later:** een verhaal over een speler heeft de regel "Over een persoon"; zie _Een fan schrijft ook bij een speler, in dezelfde tabel en op dezelfde pagina's_ (20 december 2026).
