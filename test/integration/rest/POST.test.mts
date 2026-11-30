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

import {
    type ProblemDetails,
    jsonHeaders,
    lies,
    mitToken,
    neuesRezept,
    restUrl,
} from '../constants.mts';
import { describe, expect, test } from 'vitest';
import { holeToken } from '../token.mts';

const post = async (body: unknown, token?: string) =>
    await fetch(restUrl, {
        method: 'POST',
        headers: token === undefined ? jsonHeaders : mitToken(token),
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });

describe('POST /rest', () => {
    test('neues Rezept als admin: 201 mit Location, danach ist es lesbar', async () => {
        expect.assertions(4);
        const token = await holeToken('admin');
        const rezept = neuesRezept();

        const response = await post(rezept, token);
        const location = response.headers.get('Location') ?? '';
        const gelesen = await fetch(location);

        expect(response.status).toBe(201);
        expect(location).toMatch(/\/rest\/\d+$/u);
        expect(gelesen.status).toBe(200);
        await expect(lies<{ rezeptnummer: string }>(gelesen)).resolves.toMatchObject({
            rezeptnummer: rezept.rezeptnummer,
        });
    });

    test('neues Rezept als user: 201', async () => {
        expect.assertions(1);

        const response = await post(neuesRezept(), await holeToken('user'));

        expect(response.status).toBe(201);
    });

    test('Rezeptnummer existiert bereits: 422', async () => {
        expect.assertions(2);
        const token = await holeToken('admin');

        const response = await post(neuesRezept('RZ-001'), token);
        const problem = await lies<ProblemDetails>(response);

        expect(response.status).toBe(422);
        expect(String(problem.detail)).toContain('RZ-001');
    });

    test('ungueltige Daten: 422 mit Fehlern pro Feld', async () => {
        expect.assertions(2);
        const token = await holeToken('admin');

        const response = await post({ ...neuesRezept(), bewertung: 6, kosten: -1 }, token);
        const problem = await lies<{ detail: { fieldErrors: Record<string, unknown> } }>(response);

        expect(response.status).toBe(422);
        expect(Object.keys(problem.detail.fieldErrors)).toStrictEqual(
            expect.arrayContaining(['bewertung', 'kosten']),
        );
    });

    test('unbekannte Property: 422', async () => {
        expect.assertions(1);

        const response = await post({ ...neuesRezept(), unbekannt: 1 }, await holeToken('admin'));

        expect(response.status).toBe(422);
    });

    test('kein JSON: 400', async () => {
        expect.assertions(1);

        const response = await post('{"rezeptnummer":', await holeToken('admin'));

        expect(response.status).toBe(400);
    });

    test('ohne Token: 401 mit WWW-Authenticate', async () => {
        expect.assertions(3);

        const response = await post(neuesRezept());
        const problem = await lies<ProblemDetails>(response);

        expect(response.status).toBe(401);
        expect(response.headers.get('WWW-Authenticate')).toBe('Bearer');
        expect(problem.title).toBe('Unauthorized');
    });

    test('mit ungueltigem Token: 401', async () => {
        expect.assertions(1);

        const response = await post(neuesRezept(), 'kein.gueltiger.token');

        expect(response.status).toBe(401);
    });
});
