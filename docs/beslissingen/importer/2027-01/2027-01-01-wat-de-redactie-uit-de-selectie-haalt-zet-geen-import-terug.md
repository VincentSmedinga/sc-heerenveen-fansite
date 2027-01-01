# Wat de redactie uit de selectie haalt, zet geen import terug

- **Datum:** 1 januari 2027
- **Besluit:** "Uit de selectie halen" zet een eigen merk, `players.removed_by_editors`, en geen import zet zo'n speler terug in de selectie, ook niet in het lopende seizoen (#3041).
  - "Weer in de selectie zetten" haalt het merk weg.
  - Bij het samenvoegen van twee rijen tot één wint het merk: heeft een van beide het, dan is de speler uit de selectie.
  - De migratie merkt ook wie volgens het logboek eerder door de redactie uit de selectie is gehaald en er nog uit is.
- **Waarom:** zonder merk zet de volgende import hem terug als de tabel op Wikipedia hem noemt, zoals bij een speler die het hele seizoen verhuurd is.
  Wie de redactie al had weggehaald, moet niet alsnog terugkomen.
- **Nadeel:** haalde de redactie een dubbele rij weg en voegt ze de personen daarna samen, dan is de speler uit de selectie.
  Dat gebeurt ook als een import de twee rijen zelf samenvoegt, dus zonder handeling van de redactie.
  De kaart "Selectie" zegt dat, met de knop om hem terug te zetten.
- **Alternatieven:** wachten tot het seizoen voorbij is (dan geldt de regel voor de selectie niet voor het lopende seizoen); het merk laten vallen bij een samenvoeging als de andere rij nog in de selectie staat (dan raakt de keuze van de redactie ongemerkt kwijt).
