# Hinweise zu AsciiDoctor, PlantUML und Typedoc

<!--
  Copyright (C) 2023 - present Juergen Zimmermann, Hochschule Karlsruhe

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU General Public License for more details.

  You should have received a copy of the GNU General Public License
  along with this program. If not, see <http://www.gnu.org/licenses/>.
-->

Das Projekthandbuch `projekthandbuch.adoc` ist mit AsciiDoctor geschrieben, die
Diagramme (`*.plantuml`) sind mit PlantUML beschrieben.

## Preview in VS Code

- PlantUML-Dateien: Erweiterung für PlantUML und eine Java-Installation (`JAVA_HOME`
  und `PATH`). Das Tastaturkürzel `<Alt>d` zeigt die Preview.
- AsciiDoc-Datei: Das Tastaturkürzel `<Strg><Shift>v` zeigt die Preview. Dafür muss in den
  Einstellungen von VS Code `asciidoc.use_kroki` aktiviert sein. Beide Previews brauchen
  eine Internet-Verbindung.

## Projekthandbuch als HTML

In PowerShell im Wurzelverzeichnis des Projekts:

```powershell
pnpm run asciidoctor
```

Das Skript `scripts/asciidoctor.mts` erzeugt `extras/doc/projekthandbuch/html/projekthandbuch.html`.
Die Diagramme wandelt die Erweiterung `asciidoctor-kroki` über https://kroki.io in SVG um,
deshalb ist eine Internet-Verbindung notwendig. Das Verzeichnis `html` ist in `.gitignore`.

## API-Dokumentation mit Typedoc

```powershell
pnpm run typedoc
```

Das Ergebnis liegt in `extras/doc/api` (ebenfalls in `.gitignore`), Einstieg ist `index.html`.
Typedoc 0.28 braucht die JavaScript-API von TypeScript, die das native TypeScript 7 nicht hat.
Deshalb ist Typedoc keine Abhängigkeit des Projekts, sondern läuft über `pnpm dlx` mit einer
eigenen TypeScript-Kopie. Die Einstellungen stehen in `typedoc.json`.
