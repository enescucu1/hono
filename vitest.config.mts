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

import { defineConfig } from 'vitest/config';

// globalSetup laeuft im Hauptprozess, nicht in den Workern
// oxlint-disable-next-line node/no-process-env
process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';

// https://vitest.dev/config
// oxlint-disable-next-line import/no-default-export
export default defineConfig({
    test: {
        projects: [
            {
                test: {
                    // https://vitest.dev/config/name.html
                    name: 'unit',

                    // reine Logik ohne Server, Datenbank und Keycloak
                    // https://vitest.dev/config/include.html
                    include: ['test/unit/**/*.test.mts'],

                    // https://vitest.dev/config/testtimeout.html
                    testTimeout: 1_000,
                },
            },
            {
                test: {
                    name: 'integration',

                    // rufen den LAUFENDEN Server auf: PostgreSQL, Keycloak und "pnpm run dev" muessen laufen
                    include: ['test/integration/**/*.test.mts'],

                    // Server pruefen und die DB neu laden, einmal vor allen Integrationstests
                    // https://vitest.dev/config/globalsetup.html
                    globalSetup: ['test/integration/setup.global.mts'],

                    // selbst-signiertes Zertifikat des Servers
                    env: { NODE_TLS_REJECT_UNAUTHORIZED: '0' },

                    // alle Tests teilen sich eine DB: Testdateien nacheinander
                    // https://vitest.dev/config/fileparallelism.html
                    fileParallelism: false,

                    testTimeout: 10_000,
                    hookTimeout: 30_000,
                },
            },
        ],

        // IPv4 mit Port 3001 statt 51204 (Windows reserviert manche Port-Bereiche, z.B. durch WSL2)
        // https://vitest.dev/config/api.html
        api: 3001,

        // https://vitest.dev/config/pool.html
        pool: 'threads',

        // https://vitest.dev/guide/coverage.html
        coverage: {
            // https://vitest.dev/guide/coverage.html#istanbul-provider
            // vitest run --coverage
            provider: 'istanbul',
            include: ['src/**/*.mts'],
            exclude: [
                'src/*.mts',
                'src/admin/*.mts',
                'src/config/{config,db,cors-options,paths}.mts',
                'src/db/*.mts',
                'src/mail/*.mts',
                'src/config/dev/*.mts',
                'src/logger/*.mts',
                'src/monitoring/*.mts',
                'src/security/*.mts',
                'src/rezept/graphql/*.mts',
                'src/rezept/router/{rezept-router,rezept-write-router}.mts',
                'src/rezept/service/*.mts',
            ],
            // lcov.info wird von SonarQube eingelesen
            reporter: ['text', 'html', 'lcov'],
        },
    },
});
