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

import { type ProblemDetails, jsonHeaders, lies, restUrl } from '../constants.mts';
import { describe, expect, test } from 'vitest';

type Rezept = Readonly<{
    titel: { titel: string };
    schwierigkeit: string | null;
    vegetarisch: boolean;
}>;
type Page = Readonly<{
    content: readonly Rezept[];
    page: { size: number; number: number; totalElements: number; totalPages: number };
}>;

describe('GET /rest mit Query-Parametern', () => {
    test('ohne Parameter: erste Seite mit 5 Rezepten', async () => {
        expect.assertions(5);

        const response = await fetch(restUrl);
        const { content, page } = await lies<Page>(response);

        expect(response.status).toBe(200);
        expect(content).toHaveLength(5);
        expect(page.size).toBe(5);
        expect(page.number).toBe(0);
        expect(page.totalPages).toBe(Math.ceil(page.totalElements / 5));
    });

    test('page=2 und size=3: zweite Seite', async () => {
        expect.assertions(4);

        const response = await fetch(`${restUrl}?page=2&size=3`);
        const { content, page } = await lies<Page>(response);

        expect(response.status).toBe(200);
        expect(content.length).toBeLessThanOrEqual(3);
        expect(page.size).toBe(3);
        expect(page.number).toBe(1);
    });

    test.each(['suppe', 'SUPPE'])(
        'titel=%s: Teilstring ohne Gross-/Kleinschreibung',
        async (titel) => {
            expect.assertions(3);

            const response = await fetch(`${restUrl}?titel=${titel}`);
            const { content } = await lies<Page>(response);

            expect(response.status).toBe(200);
            expect(content.length).toBeGreaterThanOrEqual(1);
            expect(
                content.every((rezept) => rezept.titel.titel.toLowerCase().includes('suppe')),
            ).toBe(true);
        },
    );

    test('vegetarisch=true und schwierigkeit=EINFACH', async () => {
        expect.assertions(3);

        const response = await fetch(`${restUrl}?vegetarisch=true&schwierigkeit=EINFACH`);
        const { content } = await lies<Page>(response);

        expect(response.status).toBe(200);
        expect(content.length).toBeGreaterThanOrEqual(1);
        expect(
            content.every((rezept) => rezept.vegetarisch && rezept.schwierigkeit === 'EINFACH'),
        ).toBe(true);
    });

    test('vegetarisch=false', async () => {
        expect.assertions(2);

        const response = await fetch(`${restUrl}?vegetarisch=false`);
        const { content } = await lies<Page>(response);

        expect(response.status).toBe(200);
        expect(content.every((rezept) => !rezept.vegetarisch)).toBe(true);
    });

    test('nicht vorhandener Titel: 404', async () => {
        expect.assertions(2);

        const response = await fetch(`${restUrl}?titel=gibtesnicht`);
        const problem = await lies<ProblemDetails>(response);

        expect(response.status).toBe(404);
        expect(problem.title).toBe('Not Found');
    });

    test.each([
        'schwierigkeit=XXX',
        'titl=suppe',
        'size=100',
        'size=0',
        'page=0',
        'vegetarisch=vielleicht',
    ])('%s: 422 mit Problem Details', async (query) => {
        expect.assertions(3);

        const response = await fetch(`${restUrl}?${query}`);
        const problem = await lies<ProblemDetails>(response);

        expect(response.status).toBe(422);
        expect(response.headers.get('Content-Type')).toContain('application/problem+json');
        expect(problem.title).toBe('Unprocessable Content');
    });
});

describe('QUERY /rest mit JSON-Body', () => {
    test('Suche mit Body', async () => {
        expect.assertions(3);

        const response = await fetch(restUrl, {
            method: 'QUERY',
            headers: jsonHeaders,
            body: JSON.stringify({ titel: 'suppe', vegetarisch: true, page: 1, size: 5 }),
        });
        const { content } = await lies<Page>(response);

        expect(response.status).toBe(200);
        expect(content.length).toBeGreaterThanOrEqual(1);
        expect(content.every((rezept) => rezept.vegetarisch)).toBe(true);
    });

    test('kein JSON: 400', async () => {
        expect.assertions(1);

        const response = await fetch(restUrl, {
            method: 'QUERY',
            headers: jsonHeaders,
            body: '{"titel":',
        });

        expect(response.status).toBe(400);
    });

    test('ungueltige Kriterien: 422', async () => {
        expect.assertions(1);

        const response = await fetch(restUrl, {
            method: 'QUERY',
            headers: jsonHeaders,
            body: JSON.stringify({ size: 100 }),
        });

        expect(response.status).toBe(422);
    });
});
