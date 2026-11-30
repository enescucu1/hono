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

import { describe, expect, test } from 'vitest';
import { invalidJson, readJson } from '../../../src/rezept/router/read-json.mts';
import { Hono } from 'hono';

// Hono-App mit einer Route, die den Body mit readJson liest
const post = async (body: string) => {
    const app = new Hono();
    app.post('/', async (c) => {
        const json = await readJson(c);
        return c.json({
            ungueltig: json === invalidJson,
            body: json === invalidJson ? null : json,
        });
    });
    return await app.request('/', {
        method: 'POST',
        body,
        headers: { 'Content-Type': 'application/json' },
    });
};

describe('readJson', () => {
    test('gueltiges JSON wird gelesen', async () => {
        expect.assertions(1);

        const response = await post('{"titel":"suppe"}');

        await expect(response.json()).resolves.toStrictEqual({
            ungueltig: false,
            body: { titel: 'suppe' },
        });
    });

    test.each(['{"titel":', 'kein json', ''])('%j ergibt invalidJson', async (body) => {
        expect.assertions(1);

        const response = await post(body);

        await expect(response.json()).resolves.toMatchObject({ ungueltig: true });
    });
});
