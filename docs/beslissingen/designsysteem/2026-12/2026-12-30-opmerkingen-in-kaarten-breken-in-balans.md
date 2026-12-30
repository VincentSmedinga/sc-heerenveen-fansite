# Opmerkingen in kaarten breken in balans

- **Datum:** 30 december 2026
- **Besluit:** alleen opmerkingen in kaarten verdelen hun woorden gelijk over de regels: de `DataLine` en de opmerking in de loopbaan.
  Een opmerking die een `DataLine` had moeten zijn, wordt er een.
  De regel is de klasse `hf-text-remark` (`text.css`).
- **Waarom:** daar is de winst het grootst: korte opmerkingen van twee tot vier regels eindigen niet meer op een of twee woorden.
- **Nadeel:** op een breed scherm kan rechts ruimte overblijven, en een getal kan los komen van zijn woord.
- **Alternatieven:** alle Meta-alinea's (de slechtste afbrekingen zaten dan in legenda's, datumregels en Beheer, zoals een datum die brak na "op 24"); de handgeschreven opmerkingen een eigen klasse geven (dan blijft de fout staan); niets doen.
