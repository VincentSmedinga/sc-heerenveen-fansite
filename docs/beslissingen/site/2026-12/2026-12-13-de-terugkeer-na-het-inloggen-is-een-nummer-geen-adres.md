# De terugkeer na het inloggen is een nummer, geen adres

- **Datum:** 13 december 2026
- **Besluit:** wie zonder sessie een pagina van een mail opent, gaat naar `/beheer/inloggen?twijfel=<nummer>`.
  De link en de code leiden na het inloggen naar de pagina van die mail.
  Door het inloggen gaat alleen dat nummer mee, en de server maakt er zelf het adres van.
  Iets anders dan een heel getal leidt naar `/beheer`.
  De inlogpagina antwoordt voor elk adres hetzelfde, met of zonder nummer.
- **Waarom:** een adres om naar terug te gaan is een bekende manier om iemand naar een andere site te sturen.
  Met een nummer kan dat niet.
- **Alternatieven:** een adres om naar terug te gaan dat we controleren (elke fout in die controle is een lek); na het inloggen altijd naar `/beheer` (de redacteur moet dan de link opnieuw openen).
- **Later:** sinds 1 januari 2027 mag de weg terug ook een pad op de eigen site zijn; zie _Na het inloggen mag de weg terug ook een eigen pad zijn_.
