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

import { createSchema, createYoga } from 'graphql-yoga';
import { Hono } from 'hono';
import { getConfig } from '../../config/config.mts';
import { paths } from '../../config/paths.mts';
import { resolvers } from './rezept-resolvers.mts';
import { typeDefs } from './rezept-typedefs.mts';

const schema = createSchema({ typeDefs, resolvers });

const { nodeEnv } = (await getConfig()).server;

// graphiql: Web-Oberflaeche im Browser, nur bei NODE_ENV=development (nicht in production und test)
const yoga = createYoga({
    schema,
    graphqlEndpoint: paths.graphql,
    graphiql: nodeEnv === 'development',
});

export const graphqlRouter = new Hono();

// GET und POST /graphql
graphqlRouter.on(['GET', 'POST'], '/', async (c) => await yoga.fetch(c.req.raw));
