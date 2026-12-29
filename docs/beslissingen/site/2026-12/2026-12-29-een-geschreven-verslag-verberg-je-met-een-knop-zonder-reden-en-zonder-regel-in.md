# Een geschreven verslag verberg je met één knop, zonder reden en zonder regel in het logboek

- **Datum:** 29 december 2026
- **Besluit:** de kaart "Geschreven verslag" op de pagina van een wedstrijd in Beheer heeft één knop, "Geschreven verslag verbergen" of "Geschreven verslag tonen".
  Er is geen veld voor een reden, geen bevestiging en geen regel in `audit_log`.
- **Waarom:** de actie is met een druk terug te draaien, en het issue vraagt niet om een logboek.
  Een nieuwe actie in het logboek vraagt een migratie, omdat `audit_log.action` een vaste lijst is.
- **Nadeel:** niemand kan later zien wie een verslag verborg; `match_recaps.hidden_at` bewaart alleen het moment.
- **Alternatieven:** `recap.hide` en `recap.show` in het logboek, met een migratie; een reden kiezen zoals bij een bericht.

**Later:** verbergen en tonen komen wel in het logboek, als `recap.hide` en `recap.show` (#2881); zie _Verbergen en tonen van een geschreven verslag komen in het logboek_.
