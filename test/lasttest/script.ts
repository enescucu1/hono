// oxlint-disable func-style, no-magic-numbers
// Copyright (C) 2024 - present Juergen Zimmermann, Hochschule Karlsruhe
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

import { check, sleep } from 'k6';
import { type Options } from 'k6/options';
import http from 'k6/http';

type Rezept = Readonly<{
    id: number;
    titel: Readonly<{ titel: string }>;
}>;

type SetupData = Readonly<{
    accessToken: string;
    recipeIds: readonly number[];
    searchTitle: string;
}>;

type TokenResponse = Readonly<{ access_token?: string }>;

type GraphqlResponse = Readonly<{
    data?: Readonly<{
        rezept?: Readonly<{ id?: number }> | null;
        rezepte?: readonly Rezept[];
    }>;
    errors?: readonly unknown[];
}>;

const baseUrl = (__ENV['BASE_URL'] ?? 'https://localhost:3000').replace(/\/$/u, '');
const restUrl = `${baseUrl}/rest`;
const graphqlUrl = `${baseUrl}/graphql`;
const tokenUrl = `${baseUrl}/auth/token`;
const stageRampUp = '5s';
const stageSteady = '20s';
const stageRampDown = '5s';

const stages = (target: number) => [
    { target: Math.min(target, 1), duration: stageRampUp },
    { target, duration: stageSteady },
    { target: 0, duration: stageRampDown },
];

export const options: Options = {
    scenarios: {
        rest_by_id: {
            exec: 'getById',
            executor: 'ramping-vus',
            startVUs: 0,
            stages: stages(2),
        },
        rest_etag: {
            exec: 'getByIdNotModified',
            executor: 'ramping-vus',
            startVUs: 0,
            stages: stages(2),
        },
        rest_search: {
            exec: 'searchByTitle',
            executor: 'ramping-vus',
            startVUs: 0,
            stages: stages(2),
        },
        graphql_by_id: {
            exec: 'queryById',
            executor: 'ramping-vus',
            startVUs: 0,
            stages: stages(2),
        },
        graphql_search: {
            exec: 'queryRecipes',
            executor: 'ramping-vus',
            startVUs: 0,
            stages: stages(2),
        },
        rest_write_lifecycle: {
            exec: 'createReadDelete',
            executor: 'ramping-vus',
            startVUs: 0,
            stages: stages(1),
        },
    },
    thresholds: {
        checks: ['rate>0.99'],
        http_req_failed: ['rate<0.01'],
    },
    insecureSkipTLSVerify: true,
};

export function setup(): SetupData {
    const username = __ENV['K6_USERNAME'];
    const password = __ENV['K6_PASSWORD'];
    if (username === undefined || password === undefined) {
        throw new Error('Set K6_USERNAME and K6_PASSWORD for the local Keycloak test user.');
    }

    const tokenResponse = http.post(tokenUrl, JSON.stringify({ username, password }), {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: 'POST /auth/token' },
    });
    if (tokenResponse.status !== 200) {
        throw new Error(`POST /auth/token returned HTTP ${tokenResponse.status}.`);
    }

    const tokenPayload = tokenResponse.json() as TokenResponse;
    const accessToken = tokenPayload.access_token;
    if (typeof accessToken !== 'string' || accessToken.length === 0) {
        throw new Error('POST /auth/token did not return an access token.');
    }

    const recipesResponse = http.get(`${restUrl}?seite=1&groesse=20`, {
        tags: { name: 'GET /rest (fixtures)' },
    });
    if (recipesResponse.status !== 200) {
        throw new Error(`GET /rest (fixtures) returned HTTP ${recipesResponse.status}.`);
    }

    const recipes = recipesResponse.json() as Rezept[];
    const usableRecipes = recipes.filter(
        (recipe) =>
            Number.isInteger(recipe.id) &&
            typeof recipe.titel?.titel === 'string' &&
            recipe.titel.titel.length > 0,
    );
    if (usableRecipes.length === 0) {
        throw new Error('No recipe fixtures found; seed the local development database first.');
    }

    return {
        accessToken,
        recipeIds: usableRecipes.map(({ id }) => id),
        searchTitle: usableRecipes[0]?.titel.titel ?? '',
    };
}

const recipeIdForIteration = (data: SetupData): number => {
    const recipeId = data.recipeIds[__ITER % data.recipeIds.length];
    if (recipeId === undefined) {
        throw new Error('No recipe fixture is available.');
    }
    return recipeId;
};

const headersWithToken = (accessToken: string) => ({
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
});

export function getById(data: SetupData) {
    const recipeId = recipeIdForIteration(data);
    const response = http.get(`${restUrl}/${recipeId}`, {
        tags: { name: 'GET /rest/:id' },
    });

    check(response, {
        'GET /rest/:id returns 200': (res) => res.status === 200,
        'GET /rest/:id has an ETag': (res) => typeof res.headers['ETag'] === 'string',
    });
    sleep(1);
}

export function getByIdNotModified(data: SetupData) {
    const recipeId = recipeIdForIteration(data);
    const initialResponse = http.get(`${restUrl}/${recipeId}`, {
        tags: { name: 'GET /rest/:id (ETag)' },
    });
    const etag = initialResponse.headers['ETag'];
    const initialResponseOk = check(initialResponse, {
        'ETag source request returns 200': (res) => res.status === 200,
        'ETag source request has an ETag': (res) => typeof res.headers['ETag'] === 'string',
    });
    if (!initialResponseOk || typeof etag !== 'string') {
        return;
    }

    const response = http.get(`${restUrl}/${recipeId}`, {
        headers: { 'If-None-Match': etag },
        tags: { name: 'GET /rest/:id (If-None-Match)' },
    });
    check(response, {
        'conditional GET returns 304': (res) => res.status === 304,
    });
    sleep(1);
}

export function searchByTitle(data: SetupData) {
    const title = encodeURIComponent(data.searchTitle);
    const response = http.get(`${restUrl}?titel=${title}&seite=1&groesse=20`, {
        tags: { name: 'GET /rest?titel=...' },
    });

    check(response, {
        'REST title search returns 200': (res) => res.status === 200,
        'REST title search returns recipes': (res) => {
            const recipes = res.json() as Rezept[];
            return Array.isArray(recipes) && recipes.length > 0;
        },
    });
    sleep(1);
}

export function queryById(data: SetupData) {
    const recipeId = recipeIdForIteration(data);
    const response = http.post(
        graphqlUrl,
        JSON.stringify({
            query: `
                query RecipeById($id: Int!) {
                    rezept(id: $id) {
                        id
                        rezeptnummer
                        titel {
                            titel
                        }
                    }
                }
            `,
            variables: { id: recipeId },
        }),
        {
            headers: { 'Content-Type': 'application/json' },
            tags: { name: 'POST /graphql rezept' },
        },
    );
    const payload = response.json() as GraphqlResponse;

    check(response, {
        'GraphQL query returns 200': (res) => res.status === 200,
        'GraphQL query resolves the recipe': () =>
            payload.errors === undefined && payload.data?.rezept?.id === recipeId,
    });
    sleep(1);
}

export function queryRecipes(data: SetupData) {
    const response = http.post(
        graphqlUrl,
        JSON.stringify({
            query: `
                query RecipesByTitle($title: String!) {
                    rezepte(suchkriterien: { titel: $title, seite: 1, groesse: 20 }) {
                        id
                        titel {
                            titel
                        }
                    }
                }
            `,
            variables: { title: data.searchTitle },
        }),
        {
            headers: { 'Content-Type': 'application/json' },
            tags: { name: 'POST /graphql rezepte' },
        },
    );
    const payload = response.json() as GraphqlResponse;

    check(response, {
        'GraphQL search returns 200': (res) => res.status === 200,
        'GraphQL search resolves recipes': () =>
            payload.errors === undefined && (payload.data?.rezepte?.length ?? 0) > 0,
    });
    sleep(1);
}

export function createReadDelete(data: SetupData) {
    const rezeptnummer = `RZ-${Math.floor(Math.random() * 900_000) + 100_000}`;
    const recipe = {
        rezeptnummer,
        bewertung: 4,
        schwierigkeit: 'MITTEL',
        kosten: 12.5,
        zubereitungszeit: 30,
        vegetarisch: true,
        titel: { titel: `k6 ${rezeptnummer}`, untertitel: 'Lasttest' },
        zutaten: [{ bezeichnung: 'Wasser', menge: 1, einheit: 'l' }],
    };
    const requestHeaders = headersWithToken(data.accessToken);
    const createResponse = http.post(restUrl, JSON.stringify(recipe), {
        headers: requestHeaders,
        tags: { name: 'POST /rest' },
    });
    const created = check(createResponse, {
        'POST /rest returns 201': (res) => res.status === 201,
        'POST /rest returns Location': (res) => typeof res.headers['Location'] === 'string',
    });
    const location = createResponse.headers['Location'];
    if (!created || typeof location !== 'string') {
        return;
    }

    const readResponse = http.get(location, {
        tags: { name: 'GET /rest/:id (new recipe)' },
    });
    check(readResponse, {
        'GET new recipe returns 200': (res) => res.status === 200,
    });

    const deleteResponse = http.del(location, null, {
        headers: requestHeaders,
        tags: { name: 'DELETE /rest/:id' },
    });
    check(deleteResponse, {
        'DELETE new recipe returns 204': (res) => res.status === 204,
    });
    sleep(1);
}
