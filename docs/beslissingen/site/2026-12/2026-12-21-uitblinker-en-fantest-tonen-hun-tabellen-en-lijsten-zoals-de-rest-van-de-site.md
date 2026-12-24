# Uitblinker en Fantest tonen hun tabellen en lijsten zoals de rest van de site

- **Datum:** 21 december 2026
- **Besluit:** de tabel met opgeslagen cijfers van Uitblinker en de lijst van de Fantest krijgen de vorm van de rest van de site (#2273).
  - De tabel "Jouw cijfers" is zo breed als haar inhoud (in een `DataTable.Group`), met de namen in `PlayerName`: de achternaam in het zwaardere gewicht, de voornaam gewoon, en niets vet van de tabel zelf.
    De trainer staat als laatste regel, zonder "(trainer)" achter zijn naam: alleen een schermlezer hoort het woord.
    `PlayerName` zelf verandert niet.
  - De knop "Wijzigen" staat onder de tabel en is een zachte, tweede knop.
    De Notice met het sluitmoment is weg, want de kaart erboven zegt al tot wanneer je kunt wijzigen.
  - De kop van de kaart is "Geef je cijfers", ook als je ze al gaf.
  - De schaal van de cijfers (3 tot 9 en +½) blijft zoals hij is.
  - Op `/fans/fantest` heet het deel onder de kaart van de komende Fantest altijd "Fantest van toen", in kaarten per jaar naast elkaar (`YearCards`).
    Elke kaart heeft in de kop het pictogram Ø voor de gemiddelde score, en boven de kaarten legt één zin uit wat dat is.
    Een maand heeft alleen het getal: geen "van 10", geen "Toen gemiddeld" en geen merkteken voor de regel.
    Een maand met te weinig deelnemers heeft een streepje, dat een schermlezer als "geen gemiddelde" zegt.
    De zin "Vragen uit het archief van de Fansite, gemaakt door de toenmalige redactie" staat daar niet meer; op de pagina van een maand blijft hij.
    De erkenning van de toenmalige redactie blijft boven de kaarten staan, met de jaren 2001 tot en met 2005, vóór de zin over het teken Ø.
  - Op de kaart "Vorige ronde" van de Fantest staat de eigen score in een pil ("7 van 10").
- **Waarom:** de tabellen en lijsten van deze twee spellen weken af van de rest van de site: breder dan hun inhoud, een tweede keer dezelfde uitleg, en een tekst voor elke maand die steeds hetzelfde zei.
  Het pictogram en de uitlegzin houden de kaarten kort, ook op een telefoon.
- **Alternatieven:** de tabel van de cijfers over de hele kaart laten lopen (dan staat de naam ver van het cijfer); een eigen tabel in de site in plaats van `DataTable` met `PlayerName` als `display`; de lijst van de Fantest als een kaart met een lijst per jaar, zoals voorheen.
- **Later:** zie _Een gesloten maand van de Fantest opent met de uitslag, en is daarna na te spelen_: de lijst heet nu ook met een maand van de redactie "Fantest van toen", niet "Eerdere maanden".
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** sinds 21 december 2026 is "Wijzigen" een gewone link met een pijl onder de tabel, geen zachte knop (#2315); zie _De andere knoppen in Fans die alleen naar een pagina gaan, zijn links in een balk of gewone links_.
