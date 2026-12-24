# Een ruststand die de oude Fansite niet kende, blijft leeg

- **Datum:** 24 november 2026
- **Besluit:** de stap `matches` van `import:old-site` (#1617) leest in 1990/91 een `*` in de opmerking van de uitslag als "ruststand niet bekend".
  - **Wat er gebeurt:** de wedstrijd krijgt geen ruststand en geen `half_time_source`, in plaats van de 0 – 0 die de oude Fansite bewaarde.
    Heeft de wedstrijd een uitslag van 0 – 0, dan blijft de ruststand 0 – 0, want die kan niets anders zijn.
    Een `*` in een ander seizoen en de opmerkingen voor verlenging en strafschoppen werken zoals eerst.
  - **Leegmaken:** de import maakt een bewaarde ruststand leeg als de rij van de oude Fansite is, `half_time_source` `oude-fansite` heeft en de bestanden de ruststand nu onbekend noemen.
    Een ruststand met bron `redactie` blijft altijd staan.
    Een wedstrijd van een andere bron wordt niet geraakt.
    Het logboek noemt het aantal ruststanden dat leeg is gemaakt, en een tweede run verandert niets.
  - **Niet geraakt:** de 16 wedstrijden uit latere seizoenen met een ruststand van 0 – 0, een uitslag met doelpunten en zonder doelpuntenregels, want er is geen `*` en geen tweede bron.
- **Waarom:** de oude site markeert zelf dat de rust niet bekend is, en dat is exacter dan raden uit "0 – 0, doelpunten en geen doelpuntenregels", dat ook een echte 0 – 0 wegneemt.
  De import is herhaalbaar en de enige plek met de regel, dus een migratie is niet nodig.
- **Alternatieven:** de regel "0 – 0, uitslag met doelpunten, geen doelpuntenregels" voor alle seizoenen (haalt echte nullen weg zonder bewijs); een migratie die de rijen per seizoen leegmaakt (zet de regel dubbel neer en volgt de bestanden niet).
- **Later:** de ruststand van een wedstrijd waarvan de oude Fansite niets vastlegde, gaat mee weg met de uitslag; zie _Een wedstrijd waarvan de oude Fansite niets vastlegde, krijgt geen uitslag_ (24 november 2026).
