# De reden bij een opslag of een besluit in het beheer is optioneel

- **Datum:** 12 november 2026
- **Besluit:** de reden is optioneel in elk formulier van Beheer dat er een vroeg, behalve het verbergen van een bericht (#1186).
  - **Veld:** een tekstveld met vrije tekst, hoogstens 300 tekens; de hint zegt:
    "Mag leeg. Komt in het logboek, hoogstens 300 tekens."
    Het geldt voor een wedstrijd invullen of aanpassen, een persoon per deel, overnemen of houden in Kwaliteit en op de wedstrijdpagina, een vastgehouden wijziging beslissen, een wedstrijd verwijderen, en een invoer of een verslag weghalen.
  - **Leeg:** `parseReason` geeft voor leeg geen fout meer, maar `undefined`, en de opslag bewaart dan geen reden: `audit_log.reason` is leeg, en bij `person.edit` ontbreekt het deel ". Reden: …" in `detail`.
    Alleen een tekst van meer dan 300 tekens geeft nog een fout.
  - **Opslag:** `match_edits.reason` is nullable (migratie 0074).
    Het logboek was dat al.
  - **Weergave:** de wedstrijdpagina in Beheer toont "Reden: …" bij de laatste invoer alleen als er een reden is.
  - **Werktabel:** de links in Kwaliteit vullen geen bron in.
  - **Verbergen blijft:** een bericht verbergen vraagt nog een reden uit de lijst, ook bij "Anders" (`parseHideReason`).
  - **Opruimen:** dezelfde migratie maakt elke reden leeg waarin "Wikipedia" of "Transfermarkt" voorkomt, in elke hoofdletter, in `match_edits.reason` en in `audit_log.reason`.
    Bij `person.edit` haalt ze het deel ". Reden: …" uit `detail` als die reden een van die woorden bevat.
    Een regel van de import in het logboek (zonder account), zoals "Niemand besliste in zeven dagen, dus de import nam Wikipedia over", blijft staan: die reden schreef geen redacteur.
    De migratie kan niet terug: de gewiste redenen staan alleen nog in een back-up.
- **Waarom:** de redactie vult veel gegevens in vanuit dezelfde bron; een verplicht woord kost tijd en geeft het logboek niets nieuws, want wie, wat en wanneer staan er al.
  Een reden die er wel toe doet, kan de redacteur nog steeds schrijven.
- **Alternatieven:** een lijst met bronnen met de laatste keuze in de sessie (sneller dan typen, maar de redacteur wil geen keuze); de bron uit de link van de werktabel invullen (de tabel weet niet waar de waarde vandaan komt); alleen optioneel bij invullen en verplicht bij aanpassen of weghalen (twee regels om te onthouden).
- **Later:** vervangt de regel "elke wijziging vraagt een reden" uit de beslissingen over het formulier van een wedstrijd en van een persoon, en de regel dat een weghaalactie een reden vraagt; de rest blijft.
