# De server tekent een deelafbeelding met `next/og` als ze wordt opgevraagd

- **Datum:** 29 december 2026
- **Besluit:** de server tekent de afbeelding bij het opvragen, met `next/og`, dat al bij Next.js zit.
  Elk appproces tekent er één tegelijk en bewaart de laatste 50.
  Mislukt het tekenen, dan komt het schild.
- **Waarom:** er komt geen tekenpakket bij, en een wijziging in het beheer of door de import is vanzelf verwerkt.
  De host heeft 4 GB geheugen voor alles op het account, dus het tekenen blijft begrensd.
- **Alternatieven:** PNG's maken bij de import (meer onderdelen, en elke wijziging in het beheer moet ze opnieuw maken); één schild voor alles houden.
- **Later:** DirectAdmin toonde op 31 december 2026 een grens van 3 GB geheugen voor het account, niet 4 GB.
  Het besluit blijft gelden.
