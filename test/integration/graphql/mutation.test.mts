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
import { holeToken } from '../token.mts';
import { neuesRezept } from '../constants.mts';

const rezeptInput = () => neuesRezept();

const createMutation = /* GraphQL */ `
    mutation ($input: RezeptInput!) {
        create(input: $input) {
            id
        }
    }
`;
const updateMutation = /* GraphQL */ `
    mutation ($input: RezeptUpdateInput!) {
        update(input: $input) {
            version
        }
    }
`;
const deleteMutation = /* GraphQL */ `
    mutation ($id: Int!) {
        delete(id: $id) {
            success
        }
    }
`;
const tokenMutation = /* GraphQL */ `
    mutation ($username: String!, $password: String!) {
        token(username: $username, password: $password) {
            access_token
            expires_in
        }
    }
`;

const legeAn = async () => {
    const { body } = await graphql<{ create: { id: number } }>(
        createMutation,
        { input: rezeptInput() },
        await holeToken('admin'),
    );
    return body.data?.create.id ?? 0;
};

// Eingabe fuer update: wie PUT ohne Rezeptnummer, aber mit ID und Version
const updateInput = (id: number, version: number) => {
    const { rezeptnummer: _rezeptnummer, ...rezept } = rezeptInput();
    return { ...rezept, id, version, bewertung: 5 };
};

describe('GraphQL Mutation create', () => {
    test('als admin: neue ID', async () => {
        expect.assertions(2);

        const { body } = await graphql<{ create: { id: number } }>(
            createMutation,
            { input: rezeptInput() },
            await holeToken('admin'),
        );

        expect(body.errors).toBeUndefined();
        expect(body.data?.create.id).toBeGreaterThan(0);
    });

    test('Rezeptnummer existiert bereits: BAD_USER_INPUT', async () => {
        expect.assertions(1);

        const { body } = await graphql<null>(
            createMutation,
            { input: neuesRezept('RZ-001') },
            await holeToken('admin'),
        );

        expect(body.errors?.[0]?.extensions.code).toBe('BAD_USER_INPUT');
    });

    test('ungueltige Daten: BAD_USER_INPUT mit Feldfehlern', async () => {
        expect.assertions(2);

        const { body } = await graphql<null>(
            createMutation,
            { input: { ...rezeptInput(), bewertung: 6 } },
            await holeToken('admin'),
        );
        const fehler = body.errors?.[0];

        expect(fehler?.extensions.code).toBe('BAD_USER_INPUT');
        expect(fehler?.extensions.details?.fieldErrors).toHaveProperty('bewertung');
    });

    test('ohne Token: UNAUTHENTICATED', async () => {
        expect.assertions(1);

        const { body } = await graphql<null>(createMutation, { input: rezeptInput() });

        expect(body.errors?.[0]?.extensions.code).toBe('UNAUTHENTICATED');
    });
});

describe('GraphQL Mutation update', () => {
    test('als user: neue Version 1', async () => {
        expect.assertions(2);
        const id = await legeAn();

        const { body } = await graphql<{ update: { version: number } }>(
            updateMutation,
            { input: updateInput(id, 0) },
            await holeToken('user'),
        );

        expect(body.errors).toBeUndefined();
        expect(body.data?.update.version).toBe(1);
    });

    test('veraltete Version: BAD_USER_INPUT', async () => {
        expect.assertions(2);
        const id = await legeAn();

        const { body } = await graphql<null>(
            updateMutation,
            { input: updateInput(id, 99) },
            await holeToken('user'),
        );
        const fehler = body.errors?.[0];

        expect(fehler?.extensions.code).toBe('BAD_USER_INPUT');
        expect(fehler?.message).toContain('zwischenzeitlich');
    });

    test('ohne Token: UNAUTHENTICATED', async () => {
        expect.assertions(1);

        const { body } = await graphql<null>(updateMutation, { input: updateInput(1, 0) });

        expect(body.errors?.[0]?.extensions.code).toBe('UNAUTHENTICATED');
    });
});

describe('GraphQL Mutation delete', () => {
    test('als admin: success true, danach false', async () => {
        expect.assertions(2);
        const id = await legeAn();
        const token = await holeToken('admin');

        const erste = await graphql<{ delete: { success: boolean } }>(
            deleteMutation,
            { id },
            token,
        );
        const zweite = await graphql<{ delete: { success: boolean } }>(
            deleteMutation,
            { id },
            token,
        );

        expect(erste.body.data?.delete.success).toBe(true);
        expect(zweite.body.data?.delete.success).toBe(false);
    });

    test('als user: FORBIDDEN', async () => {
        expect.assertions(1);
        const id = await legeAn();

        const { body } = await graphql<null>(deleteMutation, { id }, await holeToken('user'));

        expect(body.errors?.[0]?.extensions.code).toBe('FORBIDDEN');
    });
});

describe('GraphQL Mutation token', () => {
    test('admin mit Passwort p: Access Token', async () => {
        expect.assertions(2);

        const { body } = await graphql<{ token: { access_token: string; expires_in: number } }>(
            tokenMutation,
            { username: 'admin', password: 'p' },
        );

        expect(body.data?.token.access_token).toMatch(/.+\..+\..+/u);
        expect(body.data?.token.expires_in).toBeGreaterThan(0);
    });

    test('falsches Passwort: UNAUTHENTICATED', async () => {
        expect.assertions(2);

        const { body } = await graphql<{ token: null }>(tokenMutation, {
            username: 'admin',
            password: 'falsch',
        });

        expect(body.data?.token).toBeNull();
        expect(body.errors?.[0]?.extensions.code).toBe('UNAUTHENTICATED');
    });
});
