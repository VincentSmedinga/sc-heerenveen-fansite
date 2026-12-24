# `JumpBar` brengt je naar de delen van een lange pagina, en `SideBySide` is weg

- **Datum:** 20 december 2026
- **Besluit:** het ontwerpsysteem krijgt `JumpBar`: een `nav` met een eigen naam en links naar de delen van één pagina, met per deel het aantal fouten (#2218).
  - **Vast in beeld** alleen vanaf 52 rem breed en 32 rem hoog.
    De pagina houdt dan bij het scrollen de hoogte van de balk vrij (`scroll-padding`), en wat na de balk komt krijgt een `scroll-margin`, zodat de balk niets met de focus bedekt (WCAG 2.4.11).
  - **`Form.Row`** zet korte velden naast elkaar zolang ze passen.
  - **`CardColumns` met `wide`** zet twee brede kaarten pas vanaf 60 rem naast elkaar.
  - **`FieldGroup` en `RadioGroup`** nemen een eigen `aria-describedby` aan, voor uitleg die ergens anders staat.
  - **`SideBySide` is verwijderd**: niets gebruikt het nog.
- **Waarom:** het formulier van een verslag is lang, en je wilt naar een deel kunnen en zien waar de fouten zitten.
  De site heeft geen eigen CSS.
- **Alternatieven:** `Page.Shortcuts` gebruiken (die staat buiten `main`, verdwijnt op een breed scherm en telt niets); alleen de lijst met fouten (die staat boven aan de pagina en scrolt weg); de balk op een telefoon ook vast (te veel van het scherm).
