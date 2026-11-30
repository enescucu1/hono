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

import { type ProblemDetails, geaendertesRezept, lies, mitToken, restUrl } from '../constants.mts';
import { describe, expect, test } from 'vitest';
import { holeToken } from '../token.mts';

type Rezept = Readonly<{ version: number; bewertung: number; titel: { titel: string } }>;
type PutOptionen = Readonly<{ ifMatch?: string }>;

const put = async (id: number | string, body: unknown, optionen: PutOptionen = {}) => {
    const token = await holeToken('user');
    const weitere = optionen.ifMatch === undefined ? {} : { 'If-Match': optionen.ifMatch };
    return await fetch(`${restUrl}/${id}`, {
        method: 'PUT',
        headers: mitToken(token, weitere),
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });
};

// Aktuellen ETag von Rezept 30 holen (If-Match)
const etagVon30 = async () => (await fetch(`${restUrl}/30`)).headers.get('ETag') ?? '';

describe('PUT /rest/:id', () => {
    test('Rezept 30 aendern: 204 mit neuem ETag, Version steigt um 1', async () => {
        expect.assertions(5);
        const etag = await etagVon30();
        const alteVersion = Number(/\d+/u.exec(etag)?.[0]);

        const response = await put(30, geaendertesRezept(), { ifMatch: etag });
        const gelesen = await lies<Rezept>(await fetch(`${restUrl}/30`));

        expect(response.status).toBe(204);
        expect(response.headers.get('ETag')).toBe(`"${alteVersion + 1}"`);
        expect(gelesen.version).toBe(alteVersion + 1);
        expect(gelesen.bewertung).toBe(5);
        expect(gelesen.titel.titel).toBe('Kuerbissuppe neu');
    });

    test('veraltete Version: 412', async () => {
        expect.assertions(1);

        const response = await put(30, geaendertesRezept(), { ifMatch: '"999"' });

        expect(response.status).toBe(412);
    });

    test('ohne If-Match: 428', async () => {
        expect.assertions(2);

        const response = await put(30, geaendertesRezept());
        const problem = await lies<ProblemDetails>(response);

        expect(response.status).toBe(428);
        expect(problem.statusCode).toBe(428);
    });

    test('kaputter If-Match-Header: 412', async () => {
        expect.assertions(1);

        const response = await put(30, geaendertesRezept(), { ifMatch: 'abc' });

        expect(response.status).toBe(412);
    });

    test('nicht vorhandenes Rezept: 404', async () => {
        expect.assertions(1);

        const response = await put(999_999, geaendertesRezept(), { ifMatch: '"0"' });

        expect(response.status).toBe(404);
    });

    test('ungueltige Daten: 422', async () => {
        expect.assertions(1);

        const response = await put(
            30,
            { ...geaendertesRezept(), bewertung: 9 },
            { ifMatch: await etagVon30() },
        );

        expect(response.status).toBe(422);
    });

    test('Rezeptnummer kann nicht geaendert werden: 422', async () => {
        expect.assertions(1);

        const response = await put(
            30,
            { ...geaendertesRezept(), rezeptnummer: 'RZ-999' },
            { ifMatch: await etagVon30() },
        );

        expect(response.status).toBe(422);
    });

    test('kein JSON: 400', async () => {
        expect.assertions(1);

        const response = await put(30, '{"bewertung":', { ifMatch: await etagVon30() });

        expect(response.status).toBe(400);
    });

    test('ohne Token: 401', async () => {
        expect.assertions(1);

        const response = await fetch(`${restUrl}/30`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'If-Match': '"0"' },
            body: JSON.stringify(geaendertesRezept()),
        });

        expect(response.status).toBe(401);
    });
});
