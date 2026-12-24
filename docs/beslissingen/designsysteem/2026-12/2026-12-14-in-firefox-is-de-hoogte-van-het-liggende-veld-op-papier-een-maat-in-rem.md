# In Firefox is de hoogte van het liggende veld op papier een maat in rem

- **Datum:** 14 december 2026
- **Besluit:** in de regels voor Firefox is de hoogte van het liggende veld een deel van 40 rem, of van 20 rem met één team (#2138).
  Op het scherm en in andere browsers blijft het een deel van de breedte van het veld, in `cqw`.
- **Waarom:** zonder containerquery kent Firefox de breedte van het veld niet, en dan werd het veld ongeveer twee keer te hoog.
  Op dit papier is het veld steeds ongeveer 40 rem breed.
- **Nadeel:** verandert de breedte van de kaart op papier, dan moet deze maat mee.
- **Alternatieven:** een vaste verhouding met `aspect-ratio` (de rijen van het veld rekenen met de hoogte).
