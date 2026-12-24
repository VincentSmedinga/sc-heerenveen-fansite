# "Toon weer" zet de rij van het verhaal voordat het haar weghaalt

- **Datum:** 16 december 2026
- **Besluit:** "Toon weer" zet de rij van het verhaal in `hidden_stories` en haalt haar in dezelfde transactie weer weg, ook als er geen rij was (#2160).
- **Waarom:** een verhaal kan verborgen zijn zonder rij: van vóór de tabel, of met "Niet plaatsen".
  Een rij weghalen die er niet is, wacht op niemand.
  Dan vergrendelden de import en "Toon weer" tegelijk de berichten, in een andere volgorde, en konden ze in een deadlock komen.
  Een rij zetten wacht wel op een import die het verhaal vasthoudt.
  Geen andere transactie ziet de rij.
- **Alternatieven:** een slot op de bron (dan wachten alle acties op een bericht van die bron op de import, en de import op hen); niets doen en de site de actie laten herhalen (de deadlock blijft ontstaan, en breekt MariaDB de import af, dan faalt die feed één keer).
