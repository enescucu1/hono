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
import { suchkriterienSchema } from '../../../src/rezept/validation/suchkriterien-validation.mts';

describe('suchkriterienSchema', () => {
    test('ohne Parameter: page 1 und size 5', () => {
        expect.assertions(2);

        const result = suchkriterienSchema.safeParse({});

        expect(result.success).toBe(true);
        expect(result.data).toStrictEqual({ page: 1, size: 5 });
    });

    test('Query-Parameter sind Strings und werden umgewandelt', () => {
        expect.assertions(2);

        const result = suchkriterienSchema.safeParse({
            titel: 'suppe',
            schwierigkeit: 'EINFACH',
            vegetarisch: 'true',
            page: '2',
            size: '3',
        });

        expect(result.success).toBe(true);
        expect(result.data).toStrictEqual({
            titel: 'suppe',
            schwierigkeit: 'EINFACH',
            vegetarisch: true,
            page: 2,
            size: 3,
        });
    });

    test('Body bei QUERY: vegetarisch als Boolean', () => {
        expect.assertions(1);

        const result = suchkriterienSchema.safeParse({ vegetarisch: false, page: 1, size: 5 });

        expect(result.data?.vegetarisch).toBe(false);
    });

    test.each([
        ['unbekannter Parameter (Tippfehler)', { titl: 'suppe' }],
        ['alter Parametername seite', { seite: 1 }],
        ['ungueltige Schwierigkeit', { schwierigkeit: 'XXX' }],
        ['vegetarisch ist kein Boolean', { vegetarisch: 'vielleicht' }],
        ['leerer Titel', { titel: '' }],
        ['page 0', { page: '0' }],
        ['page keine Zahl', { page: 'abc' }],
        ['size 0', { size: '0' }],
        ['size 100 ist zu gross', { size: '100' }],
        ['size keine ganze Zahl', { size: '1.5' }],
    ])('%s wird abgelehnt', (_beschreibung, eingabe) => {
        expect.assertions(1);

        expect(suchkriterienSchema.safeParse(eingabe).success).toBe(false);
    });

    test('size 20 ist erlaubt', () => {
        expect.assertions(1);

        expect(suchkriterienSchema.safeParse({ size: '20' }).success).toBe(true);
    });
});
