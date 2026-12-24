# Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom

- **Datum:** 30 november 2026
- **Besluit:** de wedstrijdpagina heeft geen smalle kolom meer.
  Opstelling en Verloop staan vanaf 52 rem in twee even brede kolommen, en de bronvermelding sluit de pagina af (#1744).
- **Waarom:** beide kaarten vertellen de wedstrijd zelf.
  Naast korte kaarten van de fans was de opstelling lang en bleef er veel ruimte leeg.
- **Alternatieven:** de opstelling en het verloop in de brede kolom houden, met de rest in de smalle kolom (zoals eerder).
- **Keuzes bij het bouwen** (30 november 2026):
  - **De gebieden:** de pagina noemt haar gebieden zelf (`areasOf` in `report-page.tsx`), met `columns="equal"`, want `pageAreas` kent alleen een hoofdkolom met cellen ernaast.
    Strafschoppenserie staat in de cel van Verloop.
  - **Verversen:** de cel van Opstelling en de cel van Verloop zijn zelf de delen die tijdens de wedstrijd verversen (`lineup` en `course`).
    Eén deel om beide kaarten kan niet meer, nu ze in twee cellen staan.
    Een wikkel met `Contents` in een cel zou de ruimte tussen de kaarten in die cel weghalen.
  - **De bronvermelding** staat in een gewone cel, zonder gebied met een naam: ze staat niet naast de hoofdinhoud, en een gebied zonder bron zou leeg zijn.
    Een sectie "De bron", zoals op de Voorbeschouwing, viel daarom af.
- **Later:** zie _De pagina van een wedstrijd heeft de opstelling en het Verloop links en de gegevens en cijfers rechts_ (23 december 2026): Opstelling en Verloop staan weer onder elkaar, met een smalle kolom ernaast.
