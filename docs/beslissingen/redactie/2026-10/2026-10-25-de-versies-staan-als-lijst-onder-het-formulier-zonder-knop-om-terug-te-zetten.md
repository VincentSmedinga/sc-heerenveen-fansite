# De versies staan als lijst onder het formulier, zonder knop om terug te zetten

- **Datum:** 25 oktober 2026
- **Besluit:** onder het formulier van een artikel staat "Eerdere versies" als lijst, nieuwste bovenaan, met het nummer, de tijd en het e-mailadres van het account; de nieuwste staat erbij als "Huidige versie".
  `/beheer/artikelen/<nummer>/versies/<versienummer>` toont de versie met dezelfde `Article` en `ArticleText` als het voorbeeld, met de gegevens van de versie erboven.
  Beide zijn alleen voor een beheerder, krijgen `noindex` en `no-store` van de proxy, en geven "niet gevonden" voor een artikel of een versie die er niet is.
  Er is geen knop om terug te zetten, geen vergelijking en geen manier om een versie te verwijderen.
- **Waarom:** een lijst met een kop per versie leest op een telefoon beter dan een tabel van drie kolommen met een e-mailadres, en de lijst met artikelen heeft al dezelfde vorm.
  Wie een oude tekst wil hebben, kopieert hem uit de pagina van de versie; dat is genoeg zolang we er nog niet om vragen.
  Een versie toont de datum van het artikel zelf, of de dag van vandaag bij een concept, zoals het voorbeeld.
- **Alternatieven:** een tabel (past bij gegevens in kolommen, maar scrolt op een telefoon opzij); een terugzetknop (meer scherm en meer regels voor wat er met de publicatie gebeurt, nog niet nodig); de versies op een eigen pagina (een klik meer voor wie net iets heeft overschreven).
- **Een artikel dat alleen met SQL is gemaakt of veranderd** heeft geen versie van die wijziging, want SQL gaat om de site heen (zie `docs/artikelen.md`).
  De pagina zegt dat er nog geen versie is, en de eerstvolgende wijziging in het beheer geeft de eerste.
- **Later:** sinds 23 december 2026 staat de lijst niet meer onder het formulier, maar in de zijkolom ernaast; op een telefoon komt ze nog steeds na het formulier (#2423, zie _Een artikel en een fan hebben de acties in een kolom ernaast_ in `site/`).
