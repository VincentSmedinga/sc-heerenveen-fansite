# Na het inloggen mag de weg terug ook een eigen pad zijn

- **Datum:** 1 januari 2027
- **Besluit:** wie op de uitlegpagina inlogt, komt terug op de pagina waar het begon.
  De server neemt alleen een pad op de eigen site aan, en anders wordt het de homepage of `/beheer`.
- **Hoe:** `parsePage` in `apps/site/src/beheer/login-return.ts` weigert onder meer `//`, een backslash, stuurtekens en de inlogpagina's zelf.
  Een nummer van een mail werkt zoals eerst.
- **Waarom:** acceptatie heeft veel adressen, en een link naar een pagina moet na het inloggen die pagina tonen.
- **Nadeel:** een controle op een adres is gevoeliger voor fouten dan een nummer, dus de tests noemen de bekende trucs.
- **Alternatieven:** altijd naar de homepage (dan moet de redacteur de link opnieuw openen); het pad in een cookie bewaren (een cookie vóór het inloggen, en de link uit de mail opent soms in een andere browser).
