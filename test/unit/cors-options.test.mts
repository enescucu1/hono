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
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { corsOptions } from '../../src/config/cors-options.mts';

const origin = 'https://localhost:4200';

const holeApp = () => {
    const app = new Hono();
    app.use(cors(corsOptions));
    app.get('/', (c) => c.text('ok'));
    return app;
};

describe('CORS-Konfiguration', () => {
    test('erlaubter Origin und ETag und Location sind fuer den Browser lesbar', async () => {
        expect.assertions(3);

        const response = await holeApp().request('/', { headers: { Origin: origin } });

        expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
        expect(response.headers.get('Access-Control-Expose-Headers')).toContain('ETag');
        expect(response.headers.get('Access-Control-Expose-Headers')).toContain('Location');
    });

    test('fremder Origin wird nicht zugelassen', async () => {
        expect.assertions(1);

        const response = await holeApp().request('/', {
            headers: { Origin: 'https://example.com' },
        });

        expect(response.headers.get('Access-Control-Allow-Origin')).not.toBe('https://example.com');
    });

    test('Preflight erlaubt If-Match, If-None-Match, Authorization sowie PUT und QUERY', async () => {
        expect.assertions(4);

        const response = await holeApp().request('/', {
            method: 'OPTIONS',
            headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT' },
        });

        const headers = response.headers.get('Access-Control-Allow-Headers');
        const methods = response.headers.get('Access-Control-Allow-Methods');

        expect(headers).toContain('If-Match');
        expect(headers).toContain('If-None-Match');
        expect(headers).toContain('Authorization');
        expect(methods).toMatch(/PUT.*QUERY|QUERY.*PUT/u);
    });
});
