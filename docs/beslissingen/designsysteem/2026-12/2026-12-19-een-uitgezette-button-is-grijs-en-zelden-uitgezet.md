# Een uitgezette `Button` is grijs, en zelden uitgezet

- **Datum:** 19 december 2026
- **Besluit:** een `Button` met `disabled` heeft in alle drie de soorten een grijze vulling en gedempte tekst (grey-600 op grey-200 in licht, 4,85:1; grey-400 op grey-800 in donker, 5,10:1), verandert niet onder de muis en heeft niet het handje.
  In geforceerde kleuren is het `GrayText`.
  Zet een knop alleen uit terwijl het formulier wordt verstuurd, of als de reden in zichtbare tekst bij de knop staat.
  De stijl geldt voor elke uitgezette knop, zoals de gewone stijl van een knop, maar niet voor `IconButton` en `RoundButton`.
- **Waarom:** het beheer zet al knoppen uit, en `readonly` bestaat niet voor een knop.
- **Alternatieven:** nooit een knop uitzetten en de knoppen in het beheer veranderen; alleen een regel in de documentatie; een eigen klasse op elke `Button`, die alle tests op de opmaak van een knop had veranderd.
