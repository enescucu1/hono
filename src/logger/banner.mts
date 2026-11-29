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

/**
 * Das Modul enthaelt die Funktion {@linkcode banner}: Beim Start des Servers
 * werden Name, Umgebung und alle Routen in der Konsole angezeigt.
 * @packageDocumentation
 */

import { hostname, release, type, userInfo } from 'node:os';
import { type Hono } from 'hono';
import figlet from 'figlet';
import { getConfig } from '../config/config.mts';
import { getLogger } from './logger.mts';
import { inspectRoutes } from 'hono/dev';
import process from 'node:process';

const logger = getLogger('banner');

const config = await getConfig();

// Rechnername eines Docker-Containers: 12 Hexadezimalziffern
const containerHostname = /^[0-9a-f]{12}$/u;

// Tabelle mit den Routen: Methode und Pfad
const routesToString = (app: Hono) => {
    const zeilen = inspectRoutes(app)
        .filter(({ isMiddleware }) => !isMiddleware)
        .toSorted(
            (links, rechts) =>
                links.path.localeCompare(rechts.path) || links.method.localeCompare(rechts.method),
        );

    const breiteMethode = Math.max('Methode'.length, ...zeilen.map(({ method }) => method.length));
    const formatiere = (methode: string, pfad: string) =>
        `${methode.padEnd(breiteMethode)}  ${pfad}`;

    const breitePfad = Math.max('Pfad'.length, ...zeilen.map(({ path }) => path.length));
    return [
        formatiere('Methode', 'Pfad'),
        formatiere('-'.repeat(breiteMethode), '-'.repeat(breitePfad)),
        ...zeilen.map(({ method, path }) => formatiere(method, path)),
    ].join('\n');
};

/**
 * Ein Banner fuer den Start des Servers mit Umgebung und Routen.
 * @param app Die Hono-Applikation, deren Routen angezeigt werden.
 */
export const banner = async (app: Hono) => {
    const { nodeEnv, port } = config.server;
    const { database, host: dbHost } = config.db;
    const { level } = config.log;

    console.log();
    const text = await figlet.text('rezept 2026.10.1');
    console.log(text);

    const rechnername = hostname();
    const isContainer = containerHostname.test(rechnername);

    // https://nodejs.org/api/process.html
    logger.info('Node: %s', process.version);
    logger.info('NODE_ENV: %s', nodeEnv);
    logger.info('Rechnername: %s', rechnername);
    logger.info('Port: %d', port);
    logger.info('Betriebssystem: %s (%s)', type(), release());
    logger.info('Username: %s', userInfo().username);
    logger.info('Docker Container: %s', isContainer);
    logger.info('DB: %s auf %s', database, dbHost);
    logger.info('Log-Level: %s', level);

    const routes = routesToString(app);
    console.log();
    console.log(routes);
    console.log();
};
