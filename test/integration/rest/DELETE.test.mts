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
import { jsonHeaders, mitToken, neuesRezept, restUrl } from '../constants.mts';
import { holeToken } from '../token.mts';

const loesche = async (id: number | string, token?: string) =>
    await fetch(`${restUrl}/${id}`, {
        method: 'DELETE',
        headers: token === undefined ? jsonHeaders : mitToken(token),
    });

const legeAn = async () => {
    const response = await fetch(restUrl, {
        method: 'POST',
        headers: mitToken(await holeToken('admin')),
        body: JSON.stringify(neuesRezept()),
    });
    return (response.headers.get('Location') ?? '').split('/').pop() ?? '';
};

describe('DELETE /rest/:id', () => {
    test('Rezept 50 als admin loeschen: 204, danach 404', async () => {
        expect.assertions(2);

        const response = await loesche(50, await holeToken('admin'));
        const danach = await fetch(`${restUrl}/50`);

        expect(response.status).toBe(204);
        expect(danach.status).toBe(404);
    });

    test('neu angelegtes Rezept als admin loeschen: 204', async () => {
        expect.assertions(2);
        const id = await legeAn();

        const response = await loesche(id, await holeToken('admin'));

        expect(response.status).toBe(204);
        expect((await fetch(`${restUrl}/${id}`)).status).toBe(404);
    });

    test('nicht vorhandenes Rezept: trotzdem 204', async () => {
        expect.assertions(1);

        const response = await loesche(999_999, await holeToken('admin'));

        expect(response.status).toBe(204);
    });

    test('als user: 403', async () => {
        expect.assertions(2);
        const id = await legeAn();

        const response = await loesche(id, await holeToken('user'));

        expect(response.status).toBe(403);
        expect((await fetch(`${restUrl}/${id}`)).status).toBe(200);
    });

    test('ohne Token: 401', async () => {
        expect.assertions(1);

        const response = await loesche(1);

        expect(response.status).toBe(401);
    });
});
