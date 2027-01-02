# Een run van `Production` die een commit vond en niets deployt, is rood

- **Datum:** 2 januari 2027
- **Besluit:** vond de eerste taak een commit, dan zet de deploytaak die op productie, of een nieuwere die beide controles doorstond.
  Lukt dat niet, dan is de run rood.
- **Waarom:** groen zonder deploy is in `Production` heel gewoon, dus niemand kijkt ernaar.
  _Site › Stand_ telt een mislukte run wel.
  Op 2 januari 2027 bleef `8bbd30c30` zo van productie.
- **Alternatieven:** groen met alleen een melding, zoals tot nu toe; vanzelf een nieuwe run starten, dat vraagt meer rechten en kan blijven herhalen.
