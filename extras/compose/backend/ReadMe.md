# Backend-Server für den Appserver starten

<!--
  Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU General Public License for more details.

  You should have received a copy of the GNU General Public License
  along with this program. If not, see <http://www.gnu.org/licenses/>.
-->

Die Datei `compose.yml` bindet die Compose-Dateien für die Backend-Server ein:

- Keycloak (`extras/compose/keycloak`), das seinerseits PostgreSQL (`extras/compose/postgres`) einbindet
- Mailpit (`extras/compose/mailpit`)

Voraussetzung sind die Named Volumes (`pg_data`, `pg_tablespace`, `pg_init`, `kc_data`, `kc_tls`,
`mailpit`) und die einmalige Einrichtung von PostgreSQL und Keycloak, siehe jeweils `ReadMe.md` im
jeweiligen Ordner.

```shell
    cd extras\compose\backend
    docker compose up
    docker compose down
```

Danach startet man den Appserver mit `pnpm run dev` bzw. als Container mit
`extras/compose/rezept`. Prometheus und Grafana (`extras/compose/prometheus-grafana`) und
SonarQube (`extras/compose/sonarqube`) starten bei Bedarf getrennt.
