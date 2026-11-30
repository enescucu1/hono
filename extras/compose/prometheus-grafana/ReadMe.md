# Hinweise zum Monitoring mit Prometheus und Grafana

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

## Inhalt

- [Vorbereitung](#vorbereitung)
- [Metriken und Server-Endpunkt für Prometheus](#metriken-und-server-endpunkt-für-prometheus)
- [Prometheus als Toolkit für Monitoring](#prometheus-als-toolkit-für-monitoring)
- [Grafana: Dashboards zur Visualisierung](#grafana-dashboards-zur-visualisierung)
- [Beenden](#beenden)

## Vorbereitung

Die Daten von _Prometheus_ und _Grafana_ liegen in den _Named Volumes_ `prometheus_data` und
`grafana_data`, die Docker beim ersten Start selbst anlegt (anders als in der Vorlage des Dozenten
braucht man also weder ein Verzeichnis `prometheus-data` noch eine leere Datei `grafana.db`).

In der Konfigurationsdatei `prometheus.yml` steht unter `scrape_configs.static_configs.labels.application`
der Name des Servers (`rezept`). Prometheus ruft `https://host.docker.internal:3000/prometheus`
auf, also den Appserver auf dem Host-Rechner. Das selbst-signierte Zertifikat wird nicht geprüft
(`insecure_skip_verify`), nur das Zertifikat `src/config/tls/certificate.crt` wird in den Container
eingehängt, der private Schlüssel nicht.

Zuerst startet man den Appserver (und dafür PostgreSQL und Keycloak) und danach Prometheus und
Grafana:

```shell
    cd extras\compose\backend
    docker compose up

    # in einer 2. Shell, im Projektverzeichnis
    pnpm run dev

    # in einer 3. Shell
    cd extras\compose\prometheus-grafana
    docker compose up
```

Damit Zeitreihen entstehen, müssen Requests erzeugt werden, z.B. mit Bruno oder mit dem
Lasttest `pnpm run k6`.

## Metriken und Server-Endpunkt für Prometheus

_Metriken_ sind _Messwerte_ entlang der _Zeitachse_, z.B. Anzahl Requests, Antwortzeiten, Heap
und RAM. Damit kann man im Betrieb beobachten, ob ein Server ausgelastet oder überlastet ist.

Der Endpunkt `https://localhost:3000/prometheus` liefert die Metriken im Textformat für Prometheus
(siehe `src/monitoring` und die Route in `src/app.mts`). Er ist nicht durch einen Token geschützt,
damit Prometheus ihn abfragen kann.

## Prometheus als Toolkit für Monitoring

Mit der URL `http://localhost:9090` kann man die Metriken anzeigen, die der Prometheus-Server über
HTTP vom Appserver abruft ("Polling", alle 3 Sekunden). Port `3000`, Pfad `/prometheus` und TLS stehen
in `prometheus.yml`.

Im Suchfeld gibt man z.B. `http_requests_total` ein und klickt auf `Execute`. Im Tab _Graph_ kann man
die _Zeitreihen-Daten_ auch grafisch anzeigen. Mit `http://localhost:9090/targets` sieht man, ob der
Appserver erreichbar ist (Status `UP`).

## Grafana: Dashboards zur Visualisierung

_Grafana_ läuft im Container mit Port `3333`, weil `3000` schon der Appserver belegt:
`http://localhost:3333`. Man muss sich nicht einloggen, weil in `compose.yml` der anonyme Zugang
mit der Rolle `Admin` konfiguriert ist (nur für die lokale Entwicklung).

Die Datenquelle _Prometheus_ ist in `grafana-datasources/datasource.yml` eingetragen. Ein Dashboard
importiert man beim ersten Mal:

- _Dashboards_ > _New_ > _Import_
- bei _Grafana.com dashboard URL or ID_ die ID `11159` eingeben (_NodeJS Application Dashboard_)
- _Load_ anklicken, bei der Datenquelle _Prometheus_ auswählen, _Import_ anklicken

Das Dashboard liegt danach im Volume `grafana_data` und ist beim nächsten Start wieder da. Rechts oben
empfiehlt sich _Last 5 minutes_.

## Beenden

```shell
    cd extras\compose\prometheus-grafana
    docker compose down
```

Die Daten bleiben in den Named Volumes erhalten. Mit `docker volume rm prometheus_data grafana_data`
löscht man sie.
