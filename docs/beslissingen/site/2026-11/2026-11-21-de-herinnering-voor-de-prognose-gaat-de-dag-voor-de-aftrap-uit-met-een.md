# De herinnering voor de Prognose gaat de dag voor de aftrap uit, met een afmeldlink zonder inloggen

- **Later:** zie _Alle mails gaan in één keer om naar het kader_ (29 december 2026): het bericht staat in het kader van de huisstijl, met HTML en platte tekst en een knop om te voorspellen.
  De afmeldlink staat boven de ondertekening.

- **Datum:** 21 november 2026
- **Besluit:** een stap van de import (`sendReminders`) mailt supporters met de herinnering aan, de dag voor de aftrap van de wedstrijd waarvoor het formulier nu open staat.
  Het bericht gaat uit op de dag voor de aftrap, vanaf het Nederlandse uur `FANS_REMINDER_HOUR` (standaard 9) tot middernacht, en hoogstens `FANS_REMINDER_LIMIT` per run (standaard 100); bij de limiet krijgt de redactie één mail.
  Wie al voorspelde, de herinnering uit heeft, geblokkeerd is of voor wie de aftrap onbekend is, krijgt niets, en een afgelaste wedstrijd telt niet mee.
  Het bericht is platte tekst: de aftrap in gewone woorden, één zin, de link naar `/fans/prognose` en onderaan de afmeldlink.
  Het onderwerp is "Voorspel sc Heerenveen – FC Twente", met de thuisclub eerst.
  De link opent `/fans/herinnering/uitzetten` met een code in het adres: het nummer van de supporter, het moment waarop de code verloopt (60 dagen) en een HMAC-SHA-256 met `FANS_REMINDER_SECRET`.
  Een pagina met een knop zet de herinnering uit, zodat een mailscanner de link niet verbruikt; een ongeldige of verlopen code verandert niets en zegt dat de link niet werkt.
  Onder de bevestiging van een opgeslagen voorspelling staat de regel "Een herinnering per e-mail" met de link "Instellen", zolang de herinnering uit staat.
  De privacyverklaring noemt de herinnering, en `SECURITY.md` de code.
- **Waarom:** een aftrap is een moment, dus een herinnering de dag ervoor kan in elke run vallen; één keer per dag zou een wedstrijd missen.
  Vanaf het uur in plaats van alleen in dat uur, omdat de limiet per run de rest naar latere runs schuift, en omdat wie de herinnering om 15.00 aanzet het bericht ook nog wil.
  De afmeldlink werkt zonder inloggen, zodat afmelden even makkelijk is als aanmelden.
  Een code die de server zelf ondertekent, laat niemand de herinnering van een ander uitzetten zonder dat de server een lijst met codes bewaart.
- **Alternatieven:** een herinnering alleen in het uur van de instelling (bij meer supporters dan de limiet per run valt de rest eruit); één keer per dag draaien (een wedstrijd om 12.30 en een om 20.45 vragen een ander moment); een afmeldlink die meteen afmeldt (een mailscanner doet dat voor de supporter); een afmeldlink met een willekeurig token in de database (een tabel erbij zonder reden).
- **Let op:** het bericht gaat uit met `sendMail`, dus de zendlimiet per uur van de hosting en de SPF- en DKIM-records van het zendadres moeten kloppen voordat de Prognose op productie aan gaat (de eigenaar controleert dat bij mijn.host).
  Zonder `FANS_REMINDER_SECRET` stuurt de stap niets en zegt het logboek dat.
- **Later:** zie _De herinnering voor de Prognose gaat per wedstrijd uit_ (2 december 2026): het bericht gaat de dag voor elke open wedstrijd uit, niet alleen voor de eerstvolgende, en de limiet telt alle wedstrijden van een run samen.
  Het uur, de tekst, de afmeldlink en de code blijven zoals hier.

- **Datum:** 21 november 2026
- **Besluit:** `supporter_reminders` bewaart per supporter en wedstrijd dat het bericht is verstuurd (`UNIQUE(supporter_id, match_id)`), zonder adres of naam.
  De stap maakt de rij vlak voor het bericht uitgaat en haalt hem weg als het versturen mislukt.
  De rij verdwijnt met het account (`ON DELETE CASCADE`) en met de wedstrijd, en de stap haalt de rijen van wedstrijden van meer dan 30 dagen geleden weg, ook als de Prognose uit staat.
  De pagina "Alles wat we van je bewaren" toont voor hoeveel wedstrijden we een herinnering stuurden.
  De tabel hoort bij de tabellen van het account: de kopie van acceptatie en de dump nemen geen rijen mee.
- **Waarom:** per supporter en wedstrijd hooguit één bericht, ook bij een tweede run, een herstart of een aftrap die naar een andere dag schuift.
  Een mislukt bericht telt niet als verstuurd en wordt bij de volgende run opnieuw geprobeerd.
  Een run die crasht tussen de rij en het bericht, stuurt niets: liever een bericht te weinig dan een dubbel bericht.
  Na drie mislukte berichten achter elkaar stopt de run met versturen, zodat een mailserver die niet antwoordt de import niet ophoudt; de volgende run probeert het opnieuw.
- **Alternatieven:** de rij pas na het versturen maken (een crash daartussen stuurt het bericht dubbel); alleen een tijdvenster zonder bewaren (een herstart stuurt dan dubbel).
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de Prognose kan niet meer uit staan; de stap haalt de oude rijen weg zoals hier.
- **Later:** zie _De Prognose toont drie volle kaarten, en je voorspellingen staan op een eigen pagina_ (21 december 2026, #2272): de regel "Een herinnering per e-mail" met de link "Instellen" onder de bevestiging is vervallen.
  De schakelaar staat alleen op Mijn account.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
