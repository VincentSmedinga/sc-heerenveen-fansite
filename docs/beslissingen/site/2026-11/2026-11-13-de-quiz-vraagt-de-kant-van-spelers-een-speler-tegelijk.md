# De quiz vraagt de kant van spelers, een speler tegelijk

- **Datum:** 13 november 2026
- **Besluit:** de pagina `/beheer/kwaliteit/plaatsen/vragen` (#1194) vraagt de kant van de spelers van de lijst met vaste plaatsen (#1193) die nog geen kant hebben, een speler tegelijk.
  De spelers die er elke keer op dezelfde plaats stonden, komen eerst.
  Bij een speler staan zijn linie, zijn jaren in de selectie en de plaats die de oude opstellingen hem geven.
  Er zijn drie knoppen, Links, Midden en Rechts, en een knop Overslaan.
  Elke knop is een verzendknop, dus het werkt zonder JavaScript, en zegt voor een schermlezer de naam van de speler: "Speler 4: links".
  Het antwoord is de kant van de persoon, met dezelfde regel in het logboek als het formulier van de persoon ("kant: geen → links").
  Een speler die je overslaat, blijft in het adres (`?over=`) en komt in deze ronde niet terug; open de pagina opnieuw voor de overgeslagen spelers.
  Na een antwoord of een skip staat de focus op de kop van de volgende speler, of op de tekst dat niemand meer over is, met een klein client-component dat de focus zet als de speler wisselt (`QuestionHeading`).
  Zonder JavaScript verspringt de focus niet, en een melding die een status is, zegt wat is opgeslagen.
- **Waarom:** de redactie kent veel spelers uit het hoofd, en snel antwoorden is het doel.
  Het formulier van een persoon vraagt dezelfde kant, maar per persoon een pagina.
- **Alternatieven:** de kant bij elk formulier invullen (veel klikken); de overgeslagen spelers in de database bewaren (een tabel of kolom voor iets dat een sessie duurt).
- **Later:** de quiz staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/plaatsen/vragen` (#1305, zie _De kwaliteit van spelers en personen staat onder Spelers_).
- **Later:** zie _De kant van een speler verdwijnt uit de database en het beheer_ in `hosting-en-data/` (30 december 2026): de quiz bestaat niet meer.
