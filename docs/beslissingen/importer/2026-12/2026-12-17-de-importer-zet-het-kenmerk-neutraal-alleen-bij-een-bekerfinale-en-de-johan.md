# De importer zet het kenmerk neutraal alleen bij een bekerfinale en de Johan Cruijff Schaal

- **Datum:** 17 december 2026
- **Besluit:** de importer zet `neutral` alleen bij de ronde `Finale` van de KNVB Beker en bij elke wedstrijd van de Johan Cruijff Schaal (#1855).
  Dat geldt voor Wikipedia en voor de oude Fansite, bij een nieuwe wedstrijd en bij een bestaande.
  Voor een ander geval zet de redactie het kenmerk, en de import verandert dat nooit.
  De regel staat op één plek, `isNeutralMatch` in `packages/db/src/stadiums.ts`.
  De migratie `0130` vult bestaande wedstrijden met dezelfde regel: in de kopie van acceptatie van 17 december 2026 zijn dat vier wedstrijden, de bekerfinales van 1992/93, 1996/97 en 2008/09 en de Johan Cruijff Schaal van 2009/10.
  De import zet het kenmerk stil, zonder wijziging die wacht op een besluit.
- **Waarom:** `isOnNeutralGround` noemt ook een halve finale in mei neutraal, en dat is voor een kenmerk dat in de cijfers telt een fout.
  Voor het stadion is die ruimere regel juist goed: een fout stadion is erger dan een leeg veld.
  De migratie met dezelfde regel maakt de cijfers goed direct na de deploy, zonder dat iemand een import hoeft te draaien.
- **Alternatieven:** de bestaande regel `isOnNeutralGround` hergebruiken (telt onterecht wedstrijden mee); alles door de redactie laten zetten (de vier bekende wedstrijden blijven fout tot iemand ze zet); wachten op de eerstvolgende import van elk seizoen.
