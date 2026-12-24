# De link naar een nieuwe speler opent een nieuw tabblad

- **Datum:** 10 november 2026
- **Besluit:** de link "De speler staat er niet in? Voeg hem toe aan de selectie van `<seizoen>`" in de kaart Doelpunten van een wedstrijd opent `/beheer/spelers/nieuw` in een nieuw tabblad, en de naam van de link zegt dat (#1021).
  - **De weg terug:** het adres heeft het nummer van de wedstrijd (`wedstrijd`).
    Na het opslaan, en met "Annuleren", komt de redactie in dat tabblad op het formulier van die wedstrijd, met een melding.
    Het nummer telt alleen als de wedstrijd bestaat en bij het seizoen van de speler hoort (`findReturnMatch` in `src/beheer/player-return.ts`); anders eindigt het formulier op de lijst van de spelers.
  - **Het eerste tabblad** houdt wat de redactie al invulde.
    Elke keer dat de redactie daar terugkomt, vraagt de pagina de selectie opnieuw aan de server (`router.refresh`).
    De nieuwe speler staat dan in de kiezer van elk doelpunt.
    Zonder JavaScript gebeurt dat niet: de redactie gaat dan verder in het nieuwe tabblad.
  - **De link staat één keer** in de kaart, onder de uitleg, en niet bij elk doelpunt.
  - **De werklijst** leidt naar de kaart Doelpunten van de wedstrijd (`#doelpunten`) en toont in een eigen kolom de naam waarmee elk doelpunt binnenkwam.
    Een seizoen zonder spelers krijgt een zin boven de rijen, met een link naar de spelers van dat seizoen.
- **Waarom:** een doelpunt van ons zonder speler kan het formulier niet opslaan, dus eerst opslaan en dan naar de speler gaan werkt juist niet in het geval waar het om gaat.
  Een nieuw tabblad laat het formulier staan zoals het is, ook zonder JavaScript.
  Een link die een tabblad opent zonder dat te zeggen, verrast wie een schermlezer gebruikt.
  Eén link is genoeg: de pagina gaat over één wedstrijd en één seizoen, en een link per doelpunt herhaalt hetzelfde adres.
- **Alternatieven:** het formulier eerst opslaan (weigert op het doelpunt zonder speler, en vraagt een reden voor een half ingevuld formulier).
  De invoer bewaren in `sessionStorage` en na terugkomst terugzetten (werkt alleen met JavaScript, en de invoer van een ander bezoek kan blijven hangen).
  De invoer bewaren op de server als concept (een tabel erbij voor iets wat minuten leeft).
  Een link bij elk doelpunt.
