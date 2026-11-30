#!/usr/bin/env node
// Copyright (C) 2020 - present Juergen Zimmermann, Hochschule Karlsruhe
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

// Das Projekthandbuch (AsciiDoc mit PlantUML-Diagrammen) wird nach HTML uebersetzt.
// Die PlantUML-Diagramme werden mit der Erweiterung asciidoctor-kroki ueber https://kroki.io
// in SVG umgewandelt, d.h. eine Internet-Verbindung ist notwendig.
//
// Aufruf:   pnpm run asciidoctor
// Ergebnis: extras/doc/projekthandbuch/html/projekthandbuch.html
//
// https://github.com/asciidoctor/asciidoctor.js
// https://asciidoctor.org

import { Extensions, convertFile, getVersion } from '@asciidoctor/core';
import { join, resolve } from 'node:path';
import { register } from 'asciidoctor-kroki';

console.log(`Asciidoctor.js ${getVersion()}`);

const registry = Extensions.create();
register(registry);

const docDir = join('extras', 'doc', 'projekthandbuch');
const options = {
    safe: 'safe',
    attributes: { linkcss: true },
    base_dir: docDir,
    to_dir: 'html',
    mkdirs: true,
    extension_registry: registry,
};
await convertFile(join(docDir, 'projekthandbuch.adoc'), options);

console.log(`HTML-Datei ${resolve(docDir, 'html', 'projekthandbuch.html')}`);
