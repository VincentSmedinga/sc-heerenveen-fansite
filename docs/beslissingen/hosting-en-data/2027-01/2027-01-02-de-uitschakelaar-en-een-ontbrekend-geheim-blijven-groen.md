# De uitschakelaar en een ontbrekend geheim houden een run groen

- **Datum:** 2 januari 2027
- **Besluit:** staat `PRODUCTIE_DEPLOYS` op `uit`, of ontbreekt een geheim van de omgeving, dan blijft de run groen.
  Dat geldt ook als de schakelaar omgaat terwijl een run wacht.
- **Waarom:** beide zijn een bekende toestand met een eigen melding, geen fout.
- **Alternatieven:** een ontbrekend geheim op productie rood maken; dat verandert bestaand gedrag dat niets met deze fout te maken heeft.
