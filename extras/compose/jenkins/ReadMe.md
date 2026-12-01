# Jenkins für die lokale Entwicklung

<!--
  Copyright (C) 2020 - present Juergen Zimmermann, Hochschule Karlsruhe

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

## Jenkins starten

Im Verzeichnis `extras\compose\jenkins` den Jenkins-Container starten:

```powershell
cd extras\compose\jenkins
docker compose up -d
docker compose ps
```

Die Weboberfläche ist unter <http://localhost:7070> erreichbar. Der Port ist
absichtlich nur an `127.0.0.1` gebunden und damit vom lokalen Rechner aus
erreichbar.

## Erstkonfiguration

Beim ersten Start das initiale Administratorpasswort aus dem Container auslesen:

```powershell
docker compose exec jenkins `
  bash -c "cat /var/jenkins_home/secrets/initialAdminPassword"
```

Mit diesem Passwort den Einrichtungsassistenten abschließen, empfohlene Plugins
installieren und ein eigenes Administratorkonto anlegen. Es gibt keine
fest eingetragenen Zugangsdaten.

Das Jenkins-Home liegt im verwalteten Docker-Volume `jenkins_home` und bleibt
beim Stoppen des Containers erhalten.

## Builds für dieses Projekt

Das Repository enthält derzeit kein `Jenkinsfile`; diese Compose-Konfiguration
startet nur den Jenkins-Controller und richtet keine Pipeline ein. Für Builds
ist außerdem ein Agent mit Node.js `26.13` und pnpm `12.19` erforderlich. Die
Integrationstests benötigen zusätzlich erreichbares PostgreSQL und Keycloak
sowie die dafür vorgesehenen Zugangsdaten. Zugangsdaten in Jenkins Credentials
speichern und nicht in Pipeline-Dateien eintragen. Der TCP-Agent-Port `50000`
ist nicht veröffentlicht; Agenten bei Bedarf über WebSocket verbinden.

## Beenden

```powershell
cd extras\compose\jenkins
docker compose down
```

Das Volume mit Jenkins-Konfiguration und Jobs bleibt dabei erhalten. Der Befehl
`docker compose down --volumes` würde es löschen.
