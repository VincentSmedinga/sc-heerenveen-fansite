# De lokale database draait met Docker Compose

- **Datum:** 21 oktober 2026
- **Besluit:** de lokale MariaDB draait met Docker Compose, met de image `mariadb:10.11`.
  CI gebruikt dezelfde versie als servicecontainer.
- **Waarom:** één commando, dezelfde versie als op de hosting, en wat in CI draait is wat lokaal draait.
- **Later:** sinds 1 november 2026 heeft elke worktree een eigen database op die ene server, `fansite_<naam van de map>`; zie _Elke werkmap heeft een eigen database en eigen poorten_.
  De database `fansite` en de server zelf zijn gelijk gebleven.
- **Alternatieven:** alleen een gids voor `mariadb@10.11` met Homebrew.
  Dat vraagt geen Docker, maar werkt alleen op macOS en is lastiger gelijk te houden met CI.
- **Later:** sinds 24 december 2026 is de image `mariadb:11.8`, met een eigen volume; zie _Lokaal en in CI draait MariaDB 11.8, de versie van de host_.
