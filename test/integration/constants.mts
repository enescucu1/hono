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

// Konstanten und Hilfsfunktionen fuer die Integrationstests. Sie rufen den LAUFENDEN Server auf
// (pnpm run dev), dazu muessen PostgreSQL, Keycloak und (fuer GraphQL-Token) Mailpit laufen.

export const baseUrl = 'https://localhost:3000';
export const restUrl = `${baseUrl}/rest`;
export const graphqlUrl = `${baseUrl}/graphql`;
export const tokenUrl = `${baseUrl}/auth/token`;
export const dbPopulateUrl = `${baseUrl}/dev/db_populate`;
export const readinessUrl = `${baseUrl}/health/readiness`;

// Benutzer aus dem Keycloak-Realm "javascript"
export type Benutzer = 'admin' | 'user';
export const passwort = 'p';

export const jsonHeaders = { 'Content-Type': 'application/json' } as const;

export const mitToken = (token: string, weitere: Readonly<Record<string, string>> = {}) => ({
    ...jsonHeaders,
    Authorization: `Bearer ${token}`,
    ...weitere,
});

// Rezeptnummer RZ-100000 bis RZ-999999, damit ein Test wiederholbar ist
export const zufaelligeRezeptnummer = () =>
    `RZ-${String(Math.floor(100_000 + Math.random() * 900_000))}`;

export const neuesRezept = (rezeptnummer = zufaelligeRezeptnummer()) => ({
    rezeptnummer,
    bewertung: 4,
    schwierigkeit: 'MITTEL',
    kosten: 12.5,
    zubereitungszeit: 40,
    vegetarisch: true,
    datum: '2026-03-01',
    quelle: 'https://beispiel.de/rezept',
    schlagwoerter: ['SUPPE', 'TEST'],
    titel: { titel: 'Kuerbissuppe', untertitel: 'Mit Ingwer' },
    zutaten: [
        { bezeichnung: 'Kuerbis', menge: 800, einheit: 'g' },
        { bezeichnung: 'Ingwer', menge: 1.5, einheit: 'Stueck' },
    ],
});

// Gleiches Rezept ohne Rezeptnummer (Body bei PUT)
export const geaendertesRezept = () => {
    const { rezeptnummer: _rezeptnummer, ...rezept } = neuesRezept();
    return { ...rezept, bewertung: 5, titel: { titel: 'Kuerbissuppe neu' } };
};

// Antwort als JSON lesen, der Typ ist die Erwartung des Tests
export const lies = async <T,>(response: Response) => (await response.json()) as T;

export type ProblemDetails = Readonly<{ title: string; statusCode: number; detail: unknown }>;
