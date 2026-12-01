import { describe, expect, test } from 'vitest';
import { app } from '../../../src/app.mts';
import { randomInt } from 'node:crypto';
import { z } from 'zod';

const accessTokenSchema = z.object({ access_token: z.string().min(1) });
const firstRecipeNumber = 100_000;
const recipeNumberLimit = 1_000_000;
const recipeNumber = `RZ-${randomInt(firstRecipeNumber, recipeNumberLimit)}`;
const recipe = {
    rezeptnummer: recipeNumber,
    bewertung: 4,
    schwierigkeit: 'MITTEL',
    kosten: 12.5,
    zubereitungszeit: 30,
    vegetarisch: true,
    titel: { titel: `Vitest ${recipeNumber}`, untertitel: 'Integrationstest' },
    zutaten: [{ bezeichnung: 'Wasser', menge: 1, einheit: 'l' }],
};
const updatedRecipe = {
    ...recipe,
    bewertung: 5,
    titel: { titel: `Updated ${recipeNumber}` },
};

const authorizationHeaders = (accessToken: string): Record<string, string> => {
    return {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
    };
};

const getAccessToken = async () => {
    // oxlint-disable-next-line node/no-process-env
    const username = process.env['TEST_ADMIN_USERNAME'];
    // oxlint-disable-next-line node/no-process-env
    const password = process.env['TEST_ADMIN_PASSWORD'];
    if (username === undefined || password === undefined) {
        throw new Error(
            'Set TEST_ADMIN_USERNAME and TEST_ADMIN_PASSWORD to run integration tests.',
        );
    }

    const response = await app.request('/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
    });
    if (!response.ok) {
        throw new Error(`POST /auth/token failed with HTTP ${response.status}.`);
    }
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    return accessTokenSchema.parse(await response.json()).access_token;
};

const createRecipe = async (accessToken: string) => {
    const invalidResponse = await app.request('/rest', {
        method: 'POST',
        headers: authorizationHeaders(accessToken),
        body: JSON.stringify({}),
    });
    expect(invalidResponse.status).toBe(422);

    const response = await app.request('/rest', {
        method: 'POST',
        headers: authorizationHeaders(accessToken),
        body: JSON.stringify(recipe),
    });
    expect(response.status).toBe(201);
    const location = response.headers.get('Location');
    if (location === null) {
        throw new Error('POST /rest did not return a Location header.');
    }
    return new URL(location).pathname;
};

const readRecipe = async (recipePath: string) => {
    const response = await app.request(recipePath);
    expect(response.status).toBe(200);
    expect(response.headers.get('ETag')).toBe('"0"');
    await expect(response.json()).resolves.toMatchObject({
        rezeptnummer: recipeNumber,
        titel: recipe.titel,
        zutaten: recipe.zutaten,
    });
};

const updateRecipe = async (recipePath: string, accessToken: string) => {
    const headers = authorizationHeaders(accessToken);
    const response = await app.request(recipePath, {
        method: 'PUT',
        headers: { ...headers, 'If-Match': '"0"' },
        body: JSON.stringify(updatedRecipe),
    });
    expect(response.status).toBe(204);
    expect(response.headers.get('ETag')).toBe('"1"');

    const staleResponse = await app.request(recipePath, {
        method: 'PUT',
        headers: { ...headers, 'If-Match': '"0"' },
        body: JSON.stringify(updatedRecipe),
    });
    expect(staleResponse.status).toBe(412);

    const readResponse = await app.request(recipePath);
    expect(readResponse.status).toBe(200);
    await expect(readResponse.json()).resolves.toMatchObject({
        bewertung: 5,
        titel: { titel: `Updated ${recipeNumber}` },
    });
};

const deleteRecipe = async (recipePath: string, accessToken: string) => {
    const response = await app.request(recipePath, {
        method: 'DELETE',
        headers: authorizationHeaders(accessToken),
    });
    expect(response.status).toBe(204);

    const missingResponse = await app.request(recipePath);
    expect(missingResponse.status).toBe(404);
};

const runRecipeLifecycle = async (accessToken: string) => {
    const recipePath = await createRecipe(accessToken);
    let deleted = false;
    try {
        await readRecipe(recipePath);
        await updateRecipe(recipePath, accessToken);
        await deleteRecipe(recipePath, accessToken);
        deleted = true;
    } catch (error) {
        if (!deleted) {
            const cleanupResponse = await app.request(recipePath, {
                method: 'DELETE',
                headers: authorizationHeaders(accessToken),
            });
            if (cleanupResponse.status !== 204) {
                throw new Error(`Test recipe cleanup failed with HTTP ${cleanupResponse.status}.`, {
                    cause: error,
                });
            }
        }
        throw error;
    }
};

describe('health endpoints', () => {
    test('reports that the app is alive', async () => {
        const response = await app.request('/health/liveness');

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual({ status: 'up' });
    });

    test('reports database readiness', async () => {
        const response = await app.request('/health/readiness');

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual({ status: 'up' });
    });
});

describe('authentication', () => {
    test('obtains an access token from POST /auth/token', async () => {
        const accessToken = await getAccessToken();

        expect(accessToken).toMatch(/\S/u);
    });

    test('rejects recipe creation without a bearer token', async () => {
        const response = await app.request('/rest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
        });

        expect(response.status).toBe(401);
        expect(response.headers.get('WWW-Authenticate')).toBe('Bearer');
    });
});

describe('REST recipe workflow', () => {
    test('creates, reads, updates and deletes a recipe using the auth token', async () => {
        const accessToken = await getAccessToken();
        expect(accessToken).toMatch(/\S/u);

        await runRecipeLifecycle(accessToken);
    });
});
