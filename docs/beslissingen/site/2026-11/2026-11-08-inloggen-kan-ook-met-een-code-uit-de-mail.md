# Inloggen kan ook met een code uit de mail

- **Datum:** 8 november 2026
- **Besluit:** de mail bevat naast de link een code van 6 cijfers, die je invult op de pagina "verstuurd".
  Een app op het beginscherm van een iPhone heeft een eigen cookiepot, en de link opent in Safari, dus de sessie komt niet in de app.
  Met de code log je in waar je de pagina open hebt.
  Het veld heeft `autocomplete="one-time-code"` en `inputmode="numeric"`, zodat iOS de code uit de mail kan aanbieden.
  - De code werkt 15 minuten en één keer, samen met zijn link: gebruik je de een, dan is ook de ander op.
  - Elk verzoek krijgt een willekeurige verwijzing (`ref`, 32 bytes).
    Die staat in het adres van de pagina "verstuurd" en in het formulier, en bevat niets over het e-mailadres.
    De tabel bewaart de SHA-256 van de verwijzing en de SHA-256 van verwijzing en code samen; de code zelf staat nergens.
    Zo hoort een code bij het verzoek, en dus bij het adres, dat hem vroeg, en kan een kopie van de database de 6 cijfers niet raden.
  - Na 5 foute pogingen werkt de code niet meer, ook de goede niet.
    De teller loopt met één `UPDATE` die alleen onder de grens telt, dus gelijktijdige gokken krijgen er samen niet meer dan 5.
  - Vraag je een nieuwe link aan, dan verliest de code van de vorige zijn werking (de link blijft werken).
    Zo levert opnieuw vragen geen extra pogingen op één code op.
    Met de grens van 5 links per kwartier is het meest wat iemand kan gokken 25 pogingen op 1.000.000 per kwartier, voor een adres dat hij zelf al moet kennen.
  - Een adres zonder account, of dat is uitgezet, krijgt dezelfde pagina met ook een verwijzing; de code werkt daar nergens op, en een fout geeft overal dezelfde melding.
  - De bestaande grens voor het aanvragen van links blijft gelden.
- **Waarom:** de link werkt niet in de app, en een wachtwoord is meer om te beheren en te beveiligen.
- **Alternatieven:** alleen de link (werkt niet in de app); een wachtwoord; een link die in de app opent (iOS kan een link uit Mail niet naar een app op het beginscherm sturen); het e-mailadres in het adres van de pagina meegeven (persoonsgegevens in een URL).
