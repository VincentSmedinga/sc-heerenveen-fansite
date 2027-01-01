# De kopieën van de database krijgen de stand van de site niet

- **Datum:** 1 januari 2027
- **Besluit:** de export neemt van `site_status` alleen de structuur mee.
- **Waarom:** de cijfers gaan over één server.
  Na een verversing zou acceptatie anders de back-up van productie tonen als "laatst bekend".
- **Alternatieven:** de rijen meenemen; de volgende run van acceptatie overschrijft alleen wat daar te meten is.
