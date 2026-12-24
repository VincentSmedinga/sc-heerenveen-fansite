# De schakelaar gebruikt geen overgang tussen pagina's

- **Datum:** 11 november 2026
- **Besluit:** `SegmentedControl` en `SegmentedLinks` gebruiken geen view transition meer (#1111).
  `@view-transition`, `view-transition-name` en alle `::view-transition-*` zijn weg uit `segmented-control.css`.
  De eigenschap `place` van `SegmentedLinks` en `CompetitionSwitch`, en de custom properties `--hf-segmented-thumb-name` en `--hf-segmented-option-name` zijn weg, net als `apps/site/e2e/segmented-places.spec.ts`.
  - **De beweging blijft de bestaande:** de knop schuift met een overgang op `translate` in `--hf-motion-duration-medium` en `--hf-motion-ease-change`, en de letters gaan in dezelfde tijd van gewoon naar dik.
    Met `prefers-reduced-motion: reduce` zijn die duren 0 seconden, dus de knop springt.
    Op de site schuift hij bij elke klik, met JavaScript, omdat de wissel de waarde in dezelfde pagina verandert (zie _Welke stand, Welke wedstrijden en Welke berichten voelen sneller_ in `site/`).
  - **Zonder JavaScript:** een link laadt een nieuwe pagina, en die staat meteen goed, met de knop bij de nieuwe keuze.
    Er is geen animatie die bij het laden van een pagina start, dus geen flits en geen sprong.
    De overgang tussen documenten ging mis als de pagina laadde of naar boven scrolde.
  - **Tests:** de vier tests in `segmented-control-css.test.ts` die de view transition toetsten, zijn vervangen door drie die eisen dat er geen view transition en geen `@keyframes` of `animation` in staat en dat de knop met de bewegingstokens schuift.
    De test van `SegmentedLinks` voor de namen en `segmented-places.spec.ts` vervallen met de eigenschap `place`.
- **Waarom:** een overgang die niet altijd werkt, is slechter dan een eenvoudige die het wel doet.
  De stylelint-uitzondering voor een 'newly available' functie verdwijnt ook.
- **Alternatieven:** een fade van de knop bij het laden van een pagina (een animatie bij elke pagina, ook als de keuze niet verandert, dus een flits); de overgang met `pageswap` en `pagereveal` repareren (JavaScript op elke pagina, en dezelfde kwetsbaarheid bij laden en scrollen).
