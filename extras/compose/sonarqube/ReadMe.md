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
  along with this program. If not, see <https://www.gnu.org/licenses/>.
-->

[Juergen Zimmermann](mailto:Juergen.Zimmermann@h-ka.de)

# SonarQube lokal betreiben

Diese Compose-Konfiguration startet SonarQube Community für lokale
Codeanalysen. Für einfache Entwicklungstests wird die integrierte Datenbank
verwendet; diese Konfiguration ist nicht für einen Produktionsbetrieb gedacht.

## Start und Ersteinrichtung

```powershell
cd extras\compose\sonarqube
docker compose up -d
docker compose ps
```

Die Weboberfläche ist unter <http://localhost:9000> erreichbar. Beim ersten
Start mit `admin` / `admin` anmelden und das Passwort im Einrichtungsdialog
ändern. Der Webport ist nur an `127.0.0.1` gebunden.

SonarQube benötigt ausreichend Arbeitsspeicher. Wenn Elasticsearch beim Start
mit einer `vm.max_map_count`-Meldung fehlschlägt, muss der Wert in der
Docker-/WSL-Umgebung auf mindestens `524288` erhöht werden.

## Token erzeugen und Projekt analysieren

In SonarQube unter **My Account → Security** ein Analyse-Token erstellen. Das
Token geheim halten und nicht ins Repository schreiben. Für die Analyse muss
der SonarScanner CLI lokal installiert sein.

Im Repository-Root in PowerShell:

```powershell
$secureToken = Read-Host 'SonarQube-Token' -AsSecureString
$env:SONAR_TOKEN = [System.Net.NetworkCredential]::new('', $secureToken).Password
$env:SONAR_HOST_URL = 'http://localhost:9000'
sonar-scanner `
  -Dsonar.projectKey=buch `
  -Dsonar.projectName=buch `
  -Dsonar.sources=src `
  -Dsonar.tests=test
Remove-Item Env:SONAR_TOKEN
Remove-Variable secureToken
```

Nach Abschluss erscheint das Analyseergebnis auf der SonarQube-Projektseite.

## Daten und Beenden

SonarQube speichert Daten, Logs und Erweiterungen in den benannten Docker-Volumes
`sonarqube_data`, `sonarqube_logs` und `sonarqube_extensions`. Sie bleiben nach
dem Stoppen erhalten:

```powershell
cd extras\compose\sonarqube
docker compose down
```

`docker compose down --volumes` löscht diese Volumes und damit die gespeicherten
SonarQube-Daten.
