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
// along with this program. If not, see <http://www.gnu.org/licenses/>.

import { type Context, Hono } from 'hono';
import {
    badRequest,
    createProblemDetails,
    notFound,
    unprocessableContent,
} from '../../problem-details.mts';
import { find, findById } from '../service/rezept-service.mts';
import { invalidJson, readJson } from './read-json.mts';
import { createPage } from './page.mts';
import { parseVersion } from './etag.mts';
import { suchkriterienSchema } from '../validation/suchkriterien-validation.mts';
import { z } from 'zod';

export const rezeptGetRouter = new Hono();

// Suche fuer GET (Query-Parameter) und QUERY (JSON-Body): 200 mit Page, 404 ohne Treffer, 422 bei ungueltigen Kriterien
const suchen = async (c: Context, eingabe: unknown) => {
    const kriterien = suchkriterienSchema.safeParse(eingabe);
    if (!kriterien.success) {
        return createProblemDetails(c, unprocessableContent, z.flattenError(kriterien.error));
    }

    const slice = await find(kriterien.data);
    if (slice.content.length === 0) {
        return createProblemDetails(c, notFound, 'Keine Rezepte gefunden.');
    }
    const { page, size } = kriterien.data;
    return c.json(createPage(slice, page, size), 200);
};

// GET /rest?titel=suppe&vegetarisch=true&page=1&size=5
rezeptGetRouter.get('/', async (c) => await suchen(c, c.req.query()));

// QUERY /rest mit JSON-Body, z.B. { "titel": "suppe", "vegetarisch": true, "page": 1, "size": 5 }
rezeptGetRouter.on('QUERY', '/', async (c) => {
    const body = await readJson(c);
    if (body === invalidJson) {
        return createProblemDetails(c, badRequest, 'Der Request-Body ist kein gueltiges JSON.');
    }
    return await suchen(c, body);
});

// GET /rest/:id
rezeptGetRouter.get('/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id)) {
        return createProblemDetails(c, notFound, 'Die ID muss eine ganze Zahl sein.');
    }

    const rezept = await findById(id);
    if (rezept === undefined) {
        return createProblemDetails(c, notFound, `Kein Rezept mit der ID ${id} gefunden.`);
    }

    // ETag: Versionsnummer in Anfuehrungszeichen, z.B. "0"
    // If-None-Match ist auch mit einem schwachen ETag (W/"0") gleich, siehe etag.mts
    if (parseVersion(c.req.header('If-None-Match')) === rezept.version) {
        return c.body(null, 304);
    }
    return c.json(rezept, 200, { ETag: `"${rezept.version}"` });
});
