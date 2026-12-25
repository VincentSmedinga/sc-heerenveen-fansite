# Bij de eerste deploy slaat de workflow de dump over

- **Datum:** 16 december 2026
- **Besluit:** bij de eerste deploy, als er nog geen versie op de host staat, slaat de workflow de dump over.
- **Waarom:** er is dan nog niets te verliezen.
  De database van productie is net gekopieerd van acceptatie, en die dump is er nog.
- **Alternatieven:** altijd stoppen zonder dump (dat blokkeert de eerste deploy van productie); de dumpstap pas na de eerste deploy toevoegen.
