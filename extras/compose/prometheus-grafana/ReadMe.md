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

# Prometheus und Grafana für die Hono-Anwendung

Prometheus fragt die Metriken des Appservers unter
`https://host.docker.internal:3000/prometheus` ab. Grafana verwendet die
automatisch bereitgestellte Prometheus-Datenquelle.

## Vorbereiten und starten

Die Compose-Datei erwartet `GRAFANA_ADMIN_PASSWORD` als lokale Umgebungsvariable.
Lege im Ordner `extras\compose\prometheus-grafana` eine nicht versionierte
`.env`-Datei an:

```dotenv
GRAFANA_ADMIN_PASSWORD=<lokales-Grafana-Admin-Passwort>
```

`.env` wird von Git ignoriert. Keine echten Zugangsdaten einchecken. Die Datei
`grafana.db` wird ebenfalls lokal gehalten; wenn sie fehlt, vor dem ersten Start
eine leere Datei erstellen:

```powershell
cd extras\compose\prometheus-grafana
if (-not (Test-Path .\grafana.db)) {
    New-Item -ItemType File -Path .\grafana.db | Out-Null
}
```

Zuerst den Appserver im Repository-Root starten:

```powershell
pnpm run dev
```

In einer zweiten PowerShell Prometheus und Grafana starten:

```powershell
cd extras\compose\prometheus-grafana
docker compose up -d
docker compose ps
```

## Oberfläche und Metriken

- Prometheus: <http://localhost:9090>
- Prometheus-Ziele: <http://localhost:9090/targets>
- Grafana: <http://localhost:3333>

Bei einer neu angelegten Grafana-Datenbank lautet der Benutzer `admin`; das
Passwort ist `GRAFANA_ADMIN_PASSWORD`. Eine bereits vorhandene `grafana.db`
behält ihre bisherigen Zugangsdaten.

Die Datenquelle `Prometheus` wird über
`grafana-datasources\datasource.yml` eingerichtet. In Prometheus können zum
Beispiel `http_requests_total` und `http_request_duration_seconds_bucket`
abgefragt werden. Die App muss laufen und Requests erhalten, damit
Anwendungsmetriken entstehen.

Für lokale Entwicklung überspringt Prometheus die TLS-Zertifikatsprüfung, weil
der Appserver ein lokales Zertifikat verwenden kann. Diese Einstellung ist nicht
für öffentlich erreichbare Produktionssysteme gedacht.

## Beenden

```powershell
cd extras\compose\prometheus-grafana
docker compose down
```

Die Prometheus-Daten im Ordner `prometheus-data` und die Grafana-Datenbank
`grafana.db` bleiben erhalten.
