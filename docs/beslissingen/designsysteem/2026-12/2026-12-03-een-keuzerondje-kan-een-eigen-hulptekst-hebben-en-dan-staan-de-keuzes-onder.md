# Een keuzerondje kan een eigen hulptekst hebben, en dan staan de keuzes onder elkaar

- **Datum:** 3 december 2026
- **Besluit:** een keuze van `RadioGroup` kan een eigen `hint` hebben (#1930).
  - De hint staat onder het label van die keuze, buiten het label, en hoort bij het keuzerondje met `aria-describedby`.
    De naam van het keuzerondje blijft het label.
  - Heeft een keuze een hint, dan staan de keuzes onder elkaar, zodat elke hint bij zijn keuze blijft.
  - Zonder hint per keuze is de groep zoals hij was.
- **Waarom:** Beheer vraagt wat er met een rugnummer is gebeurd, en alleen de keuze "Het nummer was vanaf het begin fout" verandert opgeslagen opstellingen.
  Het aantal hoort bij die keuze, niet bij de hele groep.
- **Alternatieven:** het aantal in de hint van de groep; dan leest een schermlezer het bij beide keuzes.
  Of een eigen groep keuzerondjes in Beheer; dan zijn er twee groepen die hetzelfde doen.
