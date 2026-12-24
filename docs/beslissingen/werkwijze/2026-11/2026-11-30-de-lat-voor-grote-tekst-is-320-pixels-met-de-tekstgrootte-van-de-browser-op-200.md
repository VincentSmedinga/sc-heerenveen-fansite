# De lat voor grote tekst is 320 pixels met de tekstgrootte van de browser op 200 procent

- **Datum:** 30 november 2026
- **Besluit:** vanaf 320 pixels schuift geen pagina opzij, loopt geen tekst over elkaar en valt niets weg (#1795).
  Dat geldt met de tekstgrootte van de browser op 200 procent, en los daarvan met de tekstafstand van WCAG 1.4.12.
  De twee instellingen hoeven niet tegelijk.
- **Waarom:** 320 pixels is de smalste breedte die we beloven.
  De instelling van de browser is wat een bezoeker gebruikt.
  Geen succescriterium vraagt beide instellingen tegelijk.
- **Alternatieven:** 360 pixels met `font-size` in de console, zoals de checklist eerst deed (dat meldt ook problemen die een bezoeker met een groter lettertype niet ziet).
  Beide instellingen tegelijk (veel meer werk).
