# De dump laat sessies en links van supporters leeg, en houdt hun accounts

- **Datum:** 21 november 2026
- **Besluit:** de dagelijkse dump laat `supporter_sessions`, `supporter_login_links`, `supporter_email_changes` en `supporter_login_attempts` leeg, en neemt `supporters` wel mee.
  Na het terugzetten van een dump gaat de redactie met de hand de opheffingen sinds die dump na (`docs/back-ups.md`, _Terugzetten_).
- **Waarom:** een teruggezette sessie of link zou een toegang herstellen die na de dump is ingetrokken, net als bij het beheer.
  Een inloglink kan een aanmelding zijn die niemand bevestigde, en een adreswijziging bewaart het nieuwe adres tot de bevestiging: allebei horen na 15 minuten weg te zijn.
  De accounts zelf moeten terug kunnen komen.
  Het logboek van een opheffing bewaart geen nummer van het account (#1454), dus alleen de redactie kan de opheffingen terugvinden; een terugzetting is zeldzaam.
- **Alternatieven:** ook `supporters` leeg laten (een terugzetting verliest dan elk account); het nummer van een opgeheven account in het logboek bewaren (dat is een gegeven over een persoon die weg wil).
