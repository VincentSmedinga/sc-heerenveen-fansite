# `Time` geeft een schermlezer de hele weekdag voor een tijd

- **Datum:** 16 december 2026
- **Besluit:** staat een korte weekdag direct voor een tijd, dan verbergt `Time` haar voor een schermlezer en zet de hele dag erbij met `hf-visually-hidden` (#2170).
  `NewsItem` en `DiscussionItem` schrijven hun tijd met `Time`, en de zinnen in Beheer ook.
  Welke hele dag bij een korte dag hoort, staat alleen in `Time`.
  Bij andere dagen en maanden, met een datum erbij, verandert er niets.
  Wie een regel kopieert, krijgt de dag één keer, zoals op het scherm: `time.css` maakt de verborgen dag met `user-select: none` niet te selecteren.
  Safari heeft daarvoor nog `-webkit-user-select` nodig.
- **Waarom:** de geteste Nederlandse stemmen lezen de afkorting alleen direct voor een tijd niet voluit.
  Een `aria-label` op een `time`-element werkt niet betrouwbaar.
  Een nieuwe plek die `Time` of een van deze componenten gebruikt, krijgt de hele dag zonder eigen oplossing.
  Een browser kopieert geen tekst die je niet kunt selecteren, en een schermlezer leest haar wel.
  Op 16 december 2026 gaf een kopie de dag één keer in Chromium, Firefox 162 en Safari 27.2 op macOS.
  Oudere versies, iOS en Android zijn niet getest.
- **Alternatieven:** de hele dag met `content` in CSS (WCAG noemt tekst met betekenis in `content` een fout, F87); JavaScript dat bij het kopiëren de tekst aanpast (een Client Component voor elke tijd); verborgen tekst bij elke korte dag en maand (raakt veel meer onderdelen); een lange vorm als aparte prop van `NewsItem` en `DiscussionItem` (elke pagina moet die dan zelf meegeven); de site laat de HTML maken (dan staat de oplossing op elke plek opnieuw).
- **Nadeel:** een andere schermlezer kan een afkorting bij een datum wel letterlijk lezen.
