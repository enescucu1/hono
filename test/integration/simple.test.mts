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

import { baseUrl, lies, readinessUrl } from './constants.mts';
import { describe, expect, test } from 'vitest';

describe('Health und Monitoring', () => {
    test('GET /health/liveness: up', async () => {
        expect.assertions(2);

        const response = await fetch(`${baseUrl}/health/liveness`);

        expect(response.status).toBe(200);
        await expect(lies<{ status: string }>(response)).resolves.toMatchObject({ status: 'up' });
    });

    test('GET /health/readiness: up', async () => {
        expect.assertions(2);

        const response = await fetch(readinessUrl);

        expect(response.status).toBe(200);
        await expect(lies<{ status: string }>(response)).resolves.toMatchObject({ status: 'up' });
    });

    test('GET /prometheus enthaelt die Metriken', async () => {
        expect.assertions(2);

        const response = await fetch(`${baseUrl}/prometheus`);
        const text = await response.text();

        expect(response.status).toBe(200);
        expect(text).toContain('http_requests_total');
    });
});
