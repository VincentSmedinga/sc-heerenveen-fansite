# Een verslag bijhouden vanaf een telefoon: een snel scherm naast het volledige formulier

- **Datum:** 8 november 2026
- **Besluit:** naast het volledige formulier staat een snel scherm op `/beheer/wedstrijden/<nummer>/verslag/live` (#907).
  De opstelling blijft in het volledige formulier of komt via plakken (#830).
  Het snelle scherm is voor wat tijdens de wedstrijd gebeurt: een doelpunt, een kaart of een wissel, elk met een minuut en een speler, en elk meteen opgeslagen en zichtbaar voor bezoekers.
  Corrigeren kan met "Haal weg" per gebeurtenis, achter een vraag die zonder JavaScript werkt (een `Disclosure`), en met het volledige formulier.
  - Elke gebeurtenis is een post van een eigen formulier, dus het scherm werkt zonder JavaScript.
    Met JavaScript zijn de velden na een opslag leeg, staat de focus op het eerste veld en zegt een regel met `role="status"` wat is toegevoegd.
  - De spelers in de lijsten zijn de rijen van het verslag, gegroepeerd per team.
    Bij een wissel gaat iemand eruit die op het veld staat en komt iemand erin van de bank.
    Een speler van de tegenstander zonder rij in de opstelling kan bij een doelpunt met een getypte naam.
  - Wat de opbouw van de gegevens breekt (een minuut buiten de wedstrijd, blessuretijd midden in een helft, een speler die twee keer eruit gaat) wordt geweigerd met een fout bij het veld.
    Wat een regel van het verslag raakt, zoals een kaart voor iemand die al was gewisseld, wordt opgeslagen.
    Een verslag dat klaar was, wordt dan weer bezig, zoals bij het volledige formulier, en het scherm toont wat de regels vinden.
    Dezelfde controle (`checkReportForm`) beslist voor beide schermen.
- **Waarom:** een telefoon heeft geen plek voor een formulier van een pagina lang, en een redacteur kijkt naar het veld.
- **Alternatieven:** alleen het volledige formulier en vaak opslaan; alleen doelpunten snel en de rest na afloop.
