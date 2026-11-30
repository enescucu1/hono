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

// Lasttest mit Grafana k6 gegen den LAUFENDEN Server (PostgreSQL, Keycloak und "pnpm run dev").
// k6 fuehrt TypeScript direkt aus, es wird nichts uebersetzt.
//
// Installation (Windows):  winget install k6 --source winget
// Aufruf:                  pnpm run k6
//                          k6 run --env BASE_URL=https://localhost:3000 test/lasttest/script.ts
//
// Der Test liest nur (GET /rest/:id, GET /rest mit Suche, GraphQL-Query) und legt zusaetzlich
// ein Rezept an. Die Daten aus "/dev/db_populate" bleiben dadurch vollstaendig erhalten.

import { check, sleep } from 'k6';
import http from 'k6/http';
import type { Options } from 'k6/options';

const baseUrl = __ENV['BASE_URL'] ?? 'https://localhost:3000';
const restUrl = `${baseUrl}/rest`;
const jsonHeaders = { 'Content-Type': 'application/json' };

// IDs aus dem Testdatensatz (nach /dev/db_populate). Die ID 50 fehlt absichtlich: sie wird von den
// Integrationstests (DELETE) geloescht
const ids = [1, 20, 30, 40, 60];
const suchbegriffe = ['suppe', 'pasta', 'salat', 'kuchen'];

export const options: Options = {
    // selbst-signiertes Zertifikat des Servers
    insecureSkipTLSVerify: true,

    scenarios: {
        // Lesende Zugriffe: schrittweise bis 20 gleichzeitige Benutzer, dann wieder herunter
        lesen: {
            executor: 'ramping-vus',
            exec: 'lesen',
            startVUs: 0,
            stages: [
                { duration: '10s', target: 10 },
                { duration: '30s', target: 20 },
                { duration: '10s', target: 0 },
            ],
        },
        // Schreibende Zugriffe: konstant 2 neue Rezepte pro Sekunde
        schreiben: {
            executor: 'constant-arrival-rate',
            exec: 'schreiben',
            rate: 2,
            timeUnit: '1s',
            duration: '40s',
            preAllocatedVUs: 5,
        },
    },

    // Der Test gilt nur als bestanden, wenn diese Schwellenwerte eingehalten werden
    thresholds: {
        // weniger als 1 % fehlgeschlagene Requests
        http_req_failed: ['rate<0.01'],
        // 95 % aller Requests schneller als 500 ms
        http_req_duration: ['p(95)<500'],
        // 404 bei einer Suche ohne Treffer sind erwartet und zaehlen in den Checks, nicht hier
        checks: ['rate>0.99'],
    },
};

// Wird einmal vor dem Test ausgefuehrt: Access Token von POST /auth/token
export const setup = () => {
    const response = http.post(
        `${baseUrl}/auth/token`,
        JSON.stringify({ username: 'admin', password: 'p' }),
        { headers: jsonHeaders },
    );
    check(response, { 'Token erhalten': (res) => res.status === 200 });
    const token = (response.json() as { access_token: string }).access_token;
    return { token };
};

const zufall = <T>(werte: readonly T[]) => werte[Math.floor(Math.random() * werte.length)] as T;

export const lesen = () => {
    const id = http.get(`${restUrl}/${zufall(ids)}`);
    check(id, {
        'GET /rest/:id: 200': (res) => res.status === 200,
        'GET /rest/:id: ETag': (res) => res.headers['Etag'] !== undefined,
    });

    // 200 bei Treffern, 404 ohne Treffer
    // 404 ist hier erwartet und soll nicht als Fehler (http_req_failed) zaehlen
    const suche = http.get(`${restUrl}?titel=${zufall(suchbegriffe)}&size=5`, {
        responseCallback: http.expectedStatuses(200, 404),
    });
    check(suche, { 'GET /rest?titel: 200 oder 404': (res) => [200, 404].includes(res.status) });

    const graphql = http.post(
        `${baseUrl}/graphql`,
        JSON.stringify({
            query: 'query ($id: Int!) { rezept(id: $id) { id titel { titel } } }',
            variables: { id: zufall(ids) },
        }),
        { headers: jsonHeaders },
    );
    check(graphql, { 'POST /graphql: 200': (res) => res.status === 200 });

    sleep(1);
};

export const schreiben = (daten: { token: string }) => {
    // Rezeptnummer RZ-100000 bis RZ-999999, bei Kollision antwortet der Server mit 422
    const nummer = String(100_000 + Math.floor(Math.random() * 900_000));
    const response = http.post(
        restUrl,
        JSON.stringify({
            rezeptnummer: `RZ-${nummer}`,
            bewertung: 4,
            kosten: 9.99,
            zubereitungszeit: 20,
            titel: { titel: 'Lasttest-Rezept' },
            zutaten: [{ bezeichnung: 'Wasser', menge: 1, einheit: 'l' }],
        }),
        { headers: { ...jsonHeaders, Authorization: `Bearer ${daten.token}` } },
    );
    check(response, {
        'POST /rest: 201': (res) => res.status === 201,
        'POST /rest: Location': (res) => res.headers['Location'] !== undefined,
    });
};
