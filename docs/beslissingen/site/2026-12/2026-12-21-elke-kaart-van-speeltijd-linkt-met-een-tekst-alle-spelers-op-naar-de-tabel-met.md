# Elke kaart van Speeltijd linkt met een tekst "Alle spelers op …" naar de tabel met alle spelers

- **Datum:** 21 december 2026
- **Besluit:** onder elke kaart van Speeltijd staat een gewone link naar de pagina Alle spelers, alle cijfers, gesorteerd op de kolom van de kaart (#2310).
  - **Elke link hoort bij de kaart:** de kaart legt zelf vast waar de link heen gaat (`allPlayersCardLinks` in `all-players-table.ts`) en zet hem onderaan, onder de tabel en de regel over de wedstrijden.
    Verhuist een kaart naar een andere pagina, dan gaat de link mee.
    De link houdt het seizoen en de gekozen competitie, en staat niet op de afbeelding van de deelknop.
  - **De tekst noemt de kolom:** "Alle spelers op assists", "Alle spelers op de nul".
    Geen twee teksten zijn gelijk, en elke waarde van `?sorteer=` komt uit de lijst van de pagina; een test controleert dat.
  - **Een kaart die er niet is, heeft geen link:** Minuten per doelpunt en Betrokken bij doelpunten verschijnen op Speeltijd onder dezelfde regels als hun kolom op de pagina, dus een link wijst nooit naar een kolom die er niet is.
  - **De tabel Alle spelers** op Speeltijd heeft één link "Alle cijfers", zonder `?sorteer=`.
- **Waarom:** een top 5 zonder weg naar de hele lijst laat de fan raden waar de rest staat.
  De tekst noemt de kolom, omdat "alle cijfers" op tien kaarten niet zegt waarheen.
- **Alternatieven:** één algemene link "Alle cijfers" op elke kaart (tien gelijke teksten, en de tabel opent niet op de kaart waar de fan vandaan komt); een anker en een script (werkt niet zonder JavaScript).
- **Later:** zie _De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen_ (21 december 2026): vier kaarten staan nu op Doelpunten, en hun link naar de tabel met alle spelers gaat mee.
- **Later:** zie _De kaarten heten Speeltijd per speler en Beslissing_.
