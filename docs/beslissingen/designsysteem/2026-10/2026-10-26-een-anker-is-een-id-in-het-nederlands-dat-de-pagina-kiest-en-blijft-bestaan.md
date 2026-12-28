# Een anker is een `id` in het Nederlands dat de pagina kiest, en blijft bestaan

- **Datum:** 26 oktober 2026
- **Besluit:** een anker is een `id` in het Nederlands, van kleine letters, cijfers en streepjes, dat de schrijver van de pagina kiest en niet uit de tekst van de kop wordt gemaakt.
  Een oud anker blijft werken met een leeg element met het oude `id` in de kop, en een controle faalt als een gepubliceerd anker verdwijnt.
- **Waarom:** de tekst van een kop verandert vaker dan het onderwerp, en een link die ergens op staat (een andere site, een bericht in het forum) mag niet stuk gaan.
  De server ziet het deel na het hekje nooit, dus een doorverwijzing van een oud anker op de server kan niet, en een script om oude ankers om te zetten werkt alleen met JavaScript.
  Een leeg element met het oude `id` werkt overal.
  Nederlandse ankers passen bij een site in het Nederlands, en bij links die supporters aan elkaar sturen.
- **Hoe:** `Heading` weigert een `id` dat niet aan de regels voldoet, met een fout bij het renderen (`isAnchorId` in `anchor.ts`): kleine letters en cijfers in woorden met één streepje ertussen, niet langer dan 40 tekens.
  Een oud anker (`aliases`) mag de regels overtreden, want het bestond al, zoals `versie-0.2.0`.
  Een kop die naar een andere pagina verhuist, neemt zijn anker mee, en de oude pagina verwijst blijvend door in `next.config.ts`, waar elke doorverwijzing een reden heeft.
  De browser houdt het deel na het hekje vast in zo'n doorverwijzing, als de doorverwijzing er zelf geen heeft.
- **Alternatieven:** het anker automatisch uit de tekst van de kop maken (elke wijziging van de kop breekt de link); oude ankers met een script op de pagina omzetten (werkt niet zonder JavaScript); geen controle op verdwenen ankers (een link breekt dan pas als iemand het merkt).
- **Later:** zie _Het anker blijft `wanneer-hij-scoort`, ook bij de kop in de verleden tijd_: die kop op de pagina van een speler heeft twee vormen en één anker.
