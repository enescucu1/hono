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

import { dbPopulateUrl, mitToken, readinessUrl } from './constants.mts';
import { holeToken } from './token.mts';

// Wird einmal vor allen Integrationstests ausgefuehrt: Server pruefen und die DB neu laden,
// damit die Tests immer mit denselben Daten starten (ID 1, 20, 30 und 50 existieren)
export const setup = async () => {
    try {
        const readiness = await fetch(readinessUrl);
        if (!readiness.ok) {
            throw new Error(`HTTP ${readiness.status}`);
        }
    } catch (error: unknown) {
        throw new Error(
            `Der Server unter ${readinessUrl} ist nicht bereit (${String(error)}). ` +
                'Zuerst PostgreSQL, Keycloak und "pnpm run dev" starten.',
            { cause: error },
        );
    }

    const token = await holeToken('admin');
    const response = await fetch(dbPopulateUrl, {
        method: 'POST',
        headers: mitToken(token),
    });
    if (!response.ok) {
        throw new Error(`DB neu laden fehlgeschlagen: HTTP ${response.status}`);
    }
};
