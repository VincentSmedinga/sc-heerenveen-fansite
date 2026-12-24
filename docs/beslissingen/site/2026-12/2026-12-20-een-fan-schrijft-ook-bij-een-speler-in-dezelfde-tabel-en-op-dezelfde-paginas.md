# Een fan schrijft ook bij een speler, in dezelfde tabel en op dezelfde pagina's

- **Datum:** 20 december 2026
- **Besluit:** wat bij een wedstrijd werkt, werkt ook bij een speler van ons (#2233).
  - **De opslag:** `supporter_stories` krijgt `person_id` naast `match_id`.
    Een `CHECK` eist precies een van de twee, en een unieke sleutel houdt het op één verhaal per fan en speler.
  - **De persoon:** het verhaal hoort bij de persoon, niet bij het adres of bij de rij van een seizoen.
    Een oude naam in het adres leidt daarom door.
  - **Samenvoegen:** voegt de redactie twee personen samen, dan gaan de verhalen mee.
    Had een fan er bij allebei een, dan blijft het nieuwst ingestuurde, wat de status ook is.
  - **De kaart** staat onder in de zijkolom van de speler, boven de bronregel.
  - **In het beheer** staat bij zo'n verhaal "**Over een persoon.** Let extra op privéleven, gezondheid en beschuldigingen.", ook op de pagina van het account.
- **Waarom:** de regels voor de tekst, de grens per dag, het beoordelen en het opheffen van een account gelden zo vanzelf voor beide.
  Een persoon blijft dezelfde over seizoenen heen en na een nieuwe naam.
- **Alternatieven:** een eigen tabel voor spelers (alles twee keer: opslaan, beoordelen, gegevens en opheffen); het verhaal aan de naam in het adres hangen (raakt los bij een nieuwe naam); bij samenvoegen allebei houden (kan niet met één verhaal per speler).
- **Later:** zie _Een fan kan een verhaal over een speler zonder pagina lezen en verwijderen, niet wijzigen_ en _Bezoekers zien een verhaal over een speler zonder pagina nergens_ (23 december 2026, #2420).
