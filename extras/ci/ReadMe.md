# Hinweise zur CI (GitHub Actions)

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

Der Workflow `.github/workflows/ci.yml` hat zwei Jobs:

- `pruefen`: Oxfmt, Oxlint, tsc und die Unit-Tests (`pnpm test`)
- `integration`: startet PostgreSQL, Keycloak und den Appserver und führt
  `pnpm run test:integration` aus

Für den Job `integration` liegen hier die Dateien, die es nur für die CI gibt:

- `postgres/init-ci.sh`: wird vom PostgreSQL-Image beim ersten Start ausgeführt. Es schaltet TLS ein
  und legt DB, DB-User, Tablespace, Schema, Tabellen und Testdaten an, und zwar mit den SQL-Skripten
  und CSV-Dateien aus `extras/compose/postgres/init` (wie in `extras/compose/postgres/ReadMe.md`).
- `keycloak/realm-javascript.json`: Realm `javascript` mit dem Client `javascript-client` (Secret
  `ci-nur-fuer-tests`, nur für die CI), den Client-Rollen `admin` und `user` und den Benutzern `admin`
  und `user` (Passwort `p`). Keycloak importiert die Datei beim Start (`--import-realm`).

Das Zertifikat und der private Schlüssel für den Appserver, PostgreSQL und Keycloak werden bei jedem
Lauf neu erzeugt und sind nicht im Repository. Es gibt in der CI keine Geheimnisse: Das Client Secret
und die Passwörter gelten nur für die kurzlebigen Container im Lauf.

Wenn der Job fehlschlägt, gibt der letzte Schritt die Logs vom Appserver, von PostgreSQL und von
Keycloak aus.
