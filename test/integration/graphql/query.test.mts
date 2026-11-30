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
import { graphql } from './graphql-client.mts';

type Rezept = Readonly<{
    id: number;
    rezeptnummer: string;
    schwierigkeit: string | null;
    vegetarisch: boolean;
    titel: { titel: string };
    zutaten: readonly { bezeichnung: string }[];
}>;

const rezeptQuery = /* GraphQL */ `
    query ($id: Int!) {
        rezept(id: $id) {
            id
            rezeptnummer
            titel {
                titel
                untertitel
            }
            zutaten {
                bezeichnung
                menge
                einheit
            }
        }
    }
`;

const rezepteQuery = /* GraphQL */ `
    query ($suchkriterien: Suchkriterien) {
        rezepte(suchkriterien: $suchkriterien) {
            id
            schwierigkeit
            vegetarisch
            titel {
                titel
            }
            zutaten {
                bezeichnung
            }
        }
    }
`;

describe('GraphQL Query rezept', () => {
    test('vorhandene ID 1', async () => {
        expect.assertions(5);

        const { status, body } = await graphql<{ rezept: Rezept }>(rezeptQuery, { id: 1 });

        expect(status).toBe(200);
        expect(body.errors).toBeUndefined();
        expect(body.data?.rezept.rezeptnummer).toBe('RZ-001');
        expect(body.data?.rezept.titel.titel).toBe('Spaghetti Carbonara');
        expect(body.data?.rezept.zutaten.length).toBeGreaterThanOrEqual(1);
    });

    test('nicht vorhandene ID: null ohne Fehler', async () => {
        expect.assertions(2);

        const { body } = await graphql<{ rezept: null }>(rezeptQuery, { id: 999_999 });

        expect(body.errors).toBeUndefined();
        expect(body.data?.rezept).toBeNull();
    });
});

describe('GraphQL Query rezepte', () => {
    test('ohne Suchkriterien: 5 Rezepte', async () => {
        expect.assertions(2);

        const { body } = await graphql<{ rezepte: readonly Rezept[] }>(rezepteQuery);

        expect(body.errors).toBeUndefined();
        expect(body.data?.rezepte).toHaveLength(5);
    });

    test('Titel enthaelt "suppe"', async () => {
        expect.assertions(2);

        const { body } = await graphql<{ rezepte: readonly Rezept[] }>(rezepteQuery, {
            suchkriterien: { titel: 'suppe' },
        });
        const rezepte = body.data?.rezepte ?? [];

        expect(rezepte.length).toBeGreaterThanOrEqual(1);
        expect(rezepte.every((rezept) => rezept.titel.titel.toLowerCase().includes('suppe'))).toBe(
            true,
        );
    });

    test('vegetarisch und EINFACH, Zutaten werden nachgeladen', async () => {
        expect.assertions(3);

        const { body } = await graphql<{ rezepte: readonly Rezept[] }>(rezepteQuery, {
            suchkriterien: { vegetarisch: true, schwierigkeit: 'EINFACH' },
        });
        const rezepte = body.data?.rezepte ?? [];

        expect(rezepte.length).toBeGreaterThanOrEqual(1);
        expect(
            rezepte.every((rezept) => rezept.vegetarisch && rezept.schwierigkeit === 'EINFACH'),
        ).toBe(true);
        expect(rezepte.every((rezept) => rezept.zutaten.length >= 1)).toBe(true);
    });

    test('groesse 100 ist zu gross: BAD_USER_INPUT', async () => {
        expect.assertions(3);

        const { status, body } = await graphql<null>(rezepteQuery, {
            suchkriterien: { groesse: 100 },
        });
        const fehler = body.errors?.[0];

        expect(status).toBe(200);
        expect(fehler?.extensions.code).toBe('BAD_USER_INPUT');
        expect(fehler?.extensions.details?.fieldErrors).toHaveProperty('groesse');
    });
});
