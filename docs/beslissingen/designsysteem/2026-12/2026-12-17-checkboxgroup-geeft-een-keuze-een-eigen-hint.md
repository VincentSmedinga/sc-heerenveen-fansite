# `CheckboxGroup` geeft een keuze een eigen hint

- **Datum:** 17 december 2026
- **Besluit:** een optie van `CheckboxGroup` mag een `hint` hebben: een zin onder het label van die keuze, op één lijn met de tekst van het label (#1855).
  De zin hangt met `aria-describedby` aan het vakje, dus een schermlezer leest hem voor.
  De hint staat buiten het label, zodat hij niet in de naam van het vakje komt.
- **Waarom:** het vakje "Gespeeld op neutraal terrein" in het formulier van een wedstrijd heeft uitleg nodig die bij dat ene vakje hoort.
  `RadioGroup` heeft dit al per keuze, en de groep gebruikt dezelfde opzet.
- **Alternatieven:** een hint op het hele groepje (hoort dan niet bij één keuze, en bij een groep met meer vakjes weet de lezer niet welk); een losse zin onder het vakje in de pagina (niet aan het vakje gekoppeld voor een schermlezer).
