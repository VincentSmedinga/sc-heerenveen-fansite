# Naast een waarde blijft een woord in de regel van een Disclosure heel

- **Datum:** 19 december 2026
- **Besluit:** heeft een `Disclosure` een waarde, dan staan de woorden van de regel in een eigen `span` met `overflow-wrap: break-word` (#2210).
  De gekozen waarde breekt dan over meer regels, en het woord "Scheidsrechter" blijft heel.
  Die `span` mag hoogstens de regel zijn, min de pijl, de twee tussenruimten en 2em voor de waarde.
  Een woord dat langer is, breekt nog wel.
  Zonder waarde verandert er niets.
- **Waarom:** met `overflow-wrap: anywhere` op de hele regel werd het woord even hard gekrompen als de waarde.
  De grens houdt de pijl binnen de rand bij grote tekst op een telefoon.
- **Alternatieven:** de waarde alle overgebleven ruimte geven zonder `span` (een naam van een paar woorden werd dan een smalle kolom); de waarde op een eigen regel zetten (de pijl verhuist mee, ook als het past).
