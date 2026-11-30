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
import { createPage } from '../../../src/rezept/router/page.mts';

describe('createPage', () => {
    test('erste Seite: number ist 0 und totalPages wird aufgerundet', () => {
        expect.assertions(1);

        const page = createPage({ content: ['a', 'b', 'c', 'd', 'e'], totalElements: 9 }, 1, 5);

        expect(page).toStrictEqual({
            content: ['a', 'b', 'c', 'd', 'e'],
            page: { size: 5, number: 0, totalElements: 9, totalPages: 2 },
        });
    });

    test('zweite Seite: number ist 1', () => {
        expect.assertions(2);

        const { content, page } = createPage(
            { content: ['f', 'g', 'h', 'i'], totalElements: 9 },
            2,
            5,
        );

        expect(content).toHaveLength(4);
        expect(page.number).toBe(1);
    });

    test('genau ein Vielfaches der Seitengroesse: keine zusaetzliche Seite', () => {
        expect.assertions(1);

        const { page } = createPage({ content: [], totalElements: 10 }, 1, 5);

        expect(page.totalPages).toBe(2);
    });

    test('ohne Treffer: totalPages ist 0', () => {
        expect.assertions(2);

        const { content, page } = createPage({ content: [], totalElements: 0 }, 1, 5);

        expect(content).toStrictEqual([]);
        expect(page.totalPages).toBe(0);
    });
});
