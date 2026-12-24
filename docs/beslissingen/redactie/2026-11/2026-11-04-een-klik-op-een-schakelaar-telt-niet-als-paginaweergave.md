# Een klik op een schakelaar telt niet als paginaweergave

- **Datum:** 4 november 2026
- **Besluit:** de teller telt alleen een aanvraag van een hele pagina, en een klik op een schakelaar met JavaScript (`SwitchLinks`, zie _De schakelaars wisselen met JavaScript in de pagina, en de links blijven de terugval_ in `site/`) is dat niet.
  De router van Next.js vraagt de gegevens van de pagina op de achtergrond, zonder `Accept: text/html`, dus `visitOf` telt het niet.
  Het openen van hetzelfde adres in een nieuw tabblad, of een klik zonder JavaScript, is een aanvraag voor HTML en telt wel.
  De site krijgt nog steeds geen `next/link`: de test in `src/visits.test.ts` die `from 'next/link'` verbiedt, blijft.
- **Waarom:** een schakelaar verandert de weergave van een pagina die al open is, en er komt geen nieuwe pagina bij.
  Tot nu toe telde elke klik als weergave, en dat maakt de tellingen iets te hoog.
- **Gemeten:** `src/visits.test.ts` toont dat dezelfde plaats met `Accept: */*` en `Accept: text/x-component` niet telt en met `Accept: text/html` wel, en `e2e/switches.spec.ts` ziet bij elke schakelaar dat de klik geen aanvraag van een document en geen aanvraag met `text/html` doet.
- **Alternatieven:** elke klik toch laten tellen met een extra aanvraag vanuit de browser (een eigen route en een script voor de teller, wat het besluit _De proxy telt, na het antwoord, alleen een aanvraag van een pagina_ juist uitsloot).
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): er is geen teller meer om een klik van uit te sluiten.
  De site heeft nog steeds geen `next/link`, nu omdat een link van Next.js pagina's voorlaadt die een bezoeker niet opent; de test staat in `src/no-next-link.test.ts`.
- **Later:** met het baken is dat vanzelf zo, want het script stuurt alleen bij het laden van een pagina: zie _De site telt met GoatCounter, via een eigen baken_ (22 december 2026).
