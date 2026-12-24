# Van de lijst van spelers telt de eerste vlag

- **Datum:** 10 november 2026
- **Besluit:** van een regel met twee vlaggen telt de eerste (#1052).
  Een vlag die we niet kennen, geeft een waarschuwing en wordt overgeslagen: de titel krijgt dan geen land.
  Dat geldt voor een sjabloon dat geen landcode uit `@fansite/shared/countries` is, zoals `{{YU-VLAG|15}}` of `{{EN-VLAG|15}}`.
  `readPlayerList` leest de vlag, `storePlayerList` bewaart de code in `player_list_titles.country`, en het logboek noemt de titels met een onbekende vlag in een regel `Player list: …`.
- **Waarom:** de volgorde in de lijst is die van de nationaliteit waarvoor de speler uitkwam, en een gok bij een onbekend sjabloon zet een fout in de gegevens.
- **Eigen keuze bij het bouwen:** is de eerste vlag onbekend, dan telt de tweede niet.
  De tweede vlag is dan net zo'n gok als de tweede nationaliteit van Wikidata.
- **Alternatieven:** de tweede vlag nemen als de eerste onbekend is (een gok); Engeland en Joegoslavië met de hand op een land zetten (de redactie kiest dat per persoon in het beheer).
