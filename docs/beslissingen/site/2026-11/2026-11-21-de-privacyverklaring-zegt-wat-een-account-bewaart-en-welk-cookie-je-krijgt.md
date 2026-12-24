# De privacyverklaring zegt wat een account bewaart en welk cookie je krijgt

- **Datum:** 21 november 2026
- **Besluit:** met `FANS_ACCOUNTS` aan zegt `/privacy` bovenaan "De site zet geen cookies, tenzij je inlogt".
  De pagina noemt het cookie `fans-sessie`: een nummer voor de sessie, alleen naar `/fans`, tot 90 dagen na het laatste bezoek en hoogstens een jaar na het inloggen.
  Ze noemt ook het teken in `localStorage` met de schermnaam, waarmee de kop de initialen toont.
  Er komt een deel "Als je een account maakt" (anker `account`) met wat een account bewaart, wat niet, wat anderen zien, hoe lang, wat opheffen doet, wat er met een geblokkeerd account gebeurt en welke mails er komen.
  De getallen (90 dagen, een jaar, 15 minuten, 24 maanden, 30 dagen, 12 maanden) komen in de test uit dezelfde constanten als de code.
  Met accounts uit leest de pagina zoals voorheen.
  De formulieren van Account maken, de pagina Fans en de pagina "Alles wat we van je bewaren" linken naar `/privacy#account`.
- **Waarom:** een supporter moet voor het aanmelden kunnen lezen wat een account bewaart.
  Het cookie is strikt nodig voor een dienst waar de supporter zelf om vraagt en volgt niemand, dus er komt geen cookiemelding en geen aparte cookiepagina.
  De tekst staat alleen bij ingeschakelde accounts, zodat een bezoeker niets leest over een onderdeel dat er niet is.
- **Alternatieven:** een cookiemelding met toestemming (niet nodig voor een noodzakelijk cookie, en ze hindert iedereen); een aparte pagina voor accounts (twee plekken die uit elkaar lopen).
- **Let op:** de hash van het adres van een geblokkeerd account telt na 12 maanden niet meer, maar de rij verdwijnt pas bij de volgende aanmelding of controle van de redactie (`removeOldBlocks`).
  De tekst zegt dat zo.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): `/privacy` heeft altijd de tekst over het account, het cookie, de herinnering en de Fantest.
  De pagina zonder accounts bestaat niet meer.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
