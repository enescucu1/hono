// Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program. If not, see <https://www.gnu.org/licenses/>.

// Statische Code-Analyse mit SonarQube. Vorher muss der Server laufen
// (docker compose -f extras/compose/sonarqube/compose.yml up) und die Testabdeckung vorliegen
// (pnpm run test:coverage, erzeugt coverage/lcov.info).
//
// Das Token steht in der Datei .env als SONAR_TOKEN (SonarQube > My Account > Security).
// Aufruf: pnpm run sonar
//
// Weitere Einstellungen (Projektschluessel, Quellverzeichnisse, lcov-Pfad) stehen in
// sonar-project.properties.

// Die Konfiguration kommt aus der Datei .env (node --env-file=.env)
/* oxlint-disable node/no-process-env */

import { scan } from '@sonar/scan';

const serverUrl = process.env['SONAR_URL'] ?? 'http://localhost:9000';
const token = process.env['SONAR_TOKEN'];

if (token === undefined || token === '') {
    console.error('SONAR_TOKEN fehlt in der Datei .env');
    process.exit(1);
}

await scan({ serverUrl, token });
