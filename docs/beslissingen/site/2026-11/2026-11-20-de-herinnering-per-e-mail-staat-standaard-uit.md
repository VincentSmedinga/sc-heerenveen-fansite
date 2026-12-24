# De herinnering per e-mail staat standaard uit

- **Datum:** 20 november 2026
- **Besluit:** de herinnering per e-mail (`supporters.remind_by_email`) is er vanaf het begin, maar een supporter zet hem zelf aan.
  De site vraagt er niet naar bij het aanmaken van een account, zodat de aanmelding kort blijft.
- **Waarom:** het is de eerste e-mail die geen inlogbericht is, en de site mailt alleen wat een supporter zelf aanzet.
- **Alternatieven:** standaard aan met een afmeldlink.
- **Later:** sinds _De herinnering voor de Prognose gaat de dag voor de aftrap uit, met een afmeldlink zonder inloggen_ (21 november 2026) mailt de site de herinnering echt, en heeft elk bericht een afmeldlink.

- **Datum:** 21 november 2026
- **Besluit:** de Switch "Herinnering per e-mail" staat in de kaart "Jouw gegevens" onder "Naam in de standen", en is er alleen als de Prognose aan staat.
  De serveractie `saveReminder` weigert met "niet gevonden" als de Prognose uit staat.
  Anders dan "Naam in de standen" bevestigt hij met een Notice bovenaan de pagina (`?melding=herinnering-aan` of `herinnering-uit`), die de focus krijgt, en niet in het formulier zelf.
- **Waarom:** de herinnering hoort bij een spel, dus zonder Prognose heeft de keuze geen zin.
  De pagina laadt na het opslaan opnieuw, en een Notice bovenaan werkt hetzelfde met en zonder JavaScript.
- **Alternatieven:** de bevestiging in het formulier, zoals bij "Naam in de standen" (de bevestiging staat dan ver van de kop van de pagina).
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de Prognose kan niet meer uit staan.
  De Switch staat altijd in de kaart "Jouw gegevens", en `saveReminder` weigert niet meer om een instelling.
- **Later:** zie _Mijn account heeft kaarten, en de pagina's om iets te wijzigen hebben een smalle kaart_ (21 december 2026, #2276): de Switch staat in de kaart "Instellingen", met een uitleg onder zijn tekst.

- **Datum:** 21 november 2026
- **Besluit:** de keuze staat als rij "Herinnering per e-mail" op de pagina "Alles wat we van je bewaren", ook als de Prognose uit staat; dan staat er "Nee".
- **Waarom:** de pagina toont alles wat de site van het account bewaart, en de kolom bestaat altijd.
- **Alternatieven:** de rij weglaten zolang de Prognose uit staat (de pagina toont dan minder dan er bewaard is).
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de Prognose kan niet meer uit staan, en de rij staat er zoals hier.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
