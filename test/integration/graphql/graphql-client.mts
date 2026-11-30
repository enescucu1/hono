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

import { graphqlUrl, lies } from '../constants.mts';

export type GraphqlFehler = Readonly<{
    message: string;
    extensions: { code: string; details?: { fieldErrors?: Record<string, unknown> } };
}>;
export type GraphqlAntwort<T> = Readonly<{ data: T | null; errors?: readonly GraphqlFehler[] }>;

// POST /graphql mit Query oder Mutation. HTTP-Status ist bei GraphQL immer 200, Fehler stehen in "errors"
export const graphql = async <T,>(query: string, variables?: object, token?: string) => {
    const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(token === undefined ? {} : { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ query, variables }),
    });
    return { status: response.status, body: await lies<GraphqlAntwort<T>>(response) };
};
