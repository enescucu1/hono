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
    createProblemDetails,
    internalServerError,
    notFound,
    unprocessableContent,
} from '../../src/problem-details.mts';
import { describe, expect, test } from 'vitest';
import { Hono } from 'hono';

const holeProblem = async (
    statusCode: Parameters<typeof createProblemDetails>[1],
    detail?: unknown,
) => {
    const app = new Hono();
    app.get('/', (c) => createProblemDetails(c, statusCode, detail));
    return await app.request('/');
};

describe('createProblemDetails', () => {
    test('404 mit Titel, Statuscode, detail und Content-Type', async () => {
        expect.assertions(3);

        const response = await holeProblem(notFound, 'Kein Rezept gefunden.');

        expect(response.status).toBe(notFound);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        await expect(response.json()).resolves.toStrictEqual({
            title: 'Not Found',
            statusCode: notFound,
            detail: 'Kein Rezept gefunden.',
        });
    });

    test('422 mit strukturiertem detail', async () => {
        expect.assertions(2);

        const detail = { fieldErrors: { titel: ['Pflichtfeld'] } };
        const response = await holeProblem(unprocessableContent, detail);

        expect(response.status).toBe(unprocessableContent);
        await expect(response.json()).resolves.toMatchObject({
            title: 'Unprocessable Content',
            detail,
        });
    });

    test('500 hat den Titel Internal Server Error', async () => {
        expect.assertions(1);

        const response = await holeProblem(internalServerError);

        await expect(response.json()).resolves.toMatchObject({ title: 'Internal Server Error' });
    });

    test.each([
        [418, 'Client Error'],
        [502, 'Server Error'],
    ] as const)('Statuscode %d ohne eigenen Titel: %s', async (statusCode, title) => {
        expect.assertions(1);

        const response = await holeProblem(statusCode);

        await expect(response.json()).resolves.toMatchObject({ title, statusCode });
    });
});
