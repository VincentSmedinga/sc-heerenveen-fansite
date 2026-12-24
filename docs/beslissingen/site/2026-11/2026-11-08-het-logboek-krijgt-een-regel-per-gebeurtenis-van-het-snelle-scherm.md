# Het logboek krijgt één regel per gebeurtenis van het snelle scherm

- **Datum:** 8 november 2026
- **Besluit:** elke toevoeging en elke verwijdering schrijft één regel `match.edit` met een korte omschrijving, zoals "Doelpunt 23' Van Aken" of "Doelpunt 23' Van Aken weggehaald", en de reden "Verslag bijgehouden tijdens de wedstrijd".
  `saved_at` en `saved_by` van het verslag volgen elke opslag.
  Een doelpunt markeert de doelpunten als de invoer van de redactie (`match_edits`), zodat de import ze met rust laat, en laat een wijziging van Wikipedia die op de doelpunten wachtte vervallen.
  Weghalen van een gebeurtenis die er al niet meer is, schrijft niets.
- **Waarom:** wie wanneer iets invoerde moet te zien blijven, en een lopende wedstrijd geeft hooguit enkele tientallen regels.
- **Alternatieven:** één regel per opslag van het hele verslag (zegt niet wat er veranderde); geen regel voor een kaart of wissel (dan is het logboek onvolledig).
