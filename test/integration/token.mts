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

import { type Benutzer, lies, passwort, tokenUrl } from './constants.mts';

type TokenAntwort = Readonly<{ access_token: string }>;

const cache = new Map<Benutzer, string>();

// Access Token von POST /auth/token (der Server holt ihn bei Keycloak), pro Benutzer nur einmal
export const holeToken = async (benutzer: Benutzer) => {
    const vorhanden = cache.get(benutzer);
    if (vorhanden !== undefined) {
        return vorhanden;
    }

    const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: benutzer, password: passwort }),
    });
    if (!response.ok) {
        throw new Error(`Token fuer "${benutzer}" nicht erhalten: HTTP ${response.status}`);
    }
    const { access_token: token } = await lies<TokenAntwort>(response);
    cache.set(benutzer, token);
    return token;
};
