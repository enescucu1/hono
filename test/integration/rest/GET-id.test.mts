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

import { type ProblemDetails, lies, restUrl } from '../constants.mts';
import { describe, expect, test } from 'vitest';

type Rezept = Readonly<{
    id: number;
    version: number;
    rezeptnummer: string;
    titel: { titel: string; untertitel: string | null };
    zutaten: readonly unknown[];
}>;

describe('GET /rest/:id', () => {
    test('vorhandene ID: 200 mit Rezept, Titel, Zutaten und ETag', async () => {
        expect.assertions(6);

        const response = await fetch(`${restUrl}/1`);
        const rezept = await lies<Rezept>(response);

        expect(response.status).toBe(200);
        expect(response.headers.get('ETag')).toMatch(/^(?:W\/)?"\d+"$/u);
        expect(rezept.id).toBe(1);
        expect(rezept.rezeptnummer).toBe('RZ-001');
        expect(rezept.titel.titel).toBe('Spaghetti Carbonara');
        expect(rezept.zutaten.length).toBeGreaterThanOrEqual(1);
    });

    test('Rezept 20 hat keinen Untertitel', async () => {
        expect.assertions(2);

        const response = await fetch(`${restUrl}/20`);
        const rezept = await lies<Rezept>(response);

        expect(response.status).toBe(200);
        expect(rezept.titel.untertitel).toBeNull();
    });

    test('If-None-Match mit aktuellem ETag: 304 ohne Body', async () => {
        expect.assertions(3);

        const erste = await fetch(`${restUrl}/1`);
        const etag = erste.headers.get('ETag') ?? '';
        const response = await fetch(`${restUrl}/1`, { headers: { 'If-None-Match': etag } });

        expect(etag).not.toBe('');
        expect(response.status).toBe(304);
        await expect(response.text()).resolves.toBe('');
    });

    test('If-None-Match mit schwachem ETag W/"..." ergibt ebenfalls 304', async () => {
        expect.assertions(1);

        const erste = await fetch(`${restUrl}/1`);
        // der Server liefert den ETag schwach (W/"0"), hier wird er in schwacher Form zurueckgesendet
        const etag = `W/${(erste.headers.get('ETag') ?? '').replace(/^W\//u, '')}`;
        const response = await fetch(`${restUrl}/1`, { headers: { 'If-None-Match': etag } });

        expect(response.status).toBe(304);
    });

    test('If-None-Match mit veralteter Version: 200', async () => {
        expect.assertions(1);

        const response = await fetch(`${restUrl}/1`, { headers: { 'If-None-Match': '"999"' } });

        expect(response.status).toBe(200);
    });

    test.each(['999999', 'abc', '1.5'])('ID %s: 404 mit Problem Details', async (id) => {
        expect.assertions(3);

        const response = await fetch(`${restUrl}/${id}`);
        const problem = await lies<ProblemDetails>(response);

        expect(response.status).toBe(404);
        expect(response.headers.get('Content-Type')).toContain('application/problem+json');
        expect(problem.title).toBe('Not Found');
    });
});
