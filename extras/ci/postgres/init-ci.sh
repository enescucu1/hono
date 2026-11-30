#!/bin/bash
# Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License
# along with this program. If not, see <https://www.gnu.org/licenses/>.

# Einrichtung von PostgreSQL fuer die Integrationstests in der CI (GitHub Actions).
# Das offizielle PostgreSQL-Image fuehrt Skripte in /docker-entrypoint-initdb.d beim ersten Start
# als Benutzer "postgres" aus, solange der Server nur ueber den UNIX-Socket erreichbar ist.
#
# Es macht dasselbe wie die Anleitung in extras/compose/postgres/ReadMe.md:
#   - TLS einschalten (Zertifikat und Schluessel aus dem Verzeichnis CERT_DIR)
#   - DB, DB-User, Tablespace, Schema, Tabellen und Testdaten aus extras/compose/postgres/init

set -euo pipefail

init="${INIT_DIR:-/init}/rezept"
certs="${CERT_DIR:-/certs}"
tablespace="${TABLESPACE_DIR:-/tablespace}/rezept"
export PGPASSWORD=p

# TLS: PostgreSQL verlangt, dass der private Schluessel nur dem Benutzer "postgres" gehoert
cp "$certs/server.crt" "$certs/server.key" "$PGDATA/"
chmod 600 "$PGDATA/server.key"
cat >> "$PGDATA/postgresql.conf" <<CONF
ssl = on
ssl_cert_file = '$PGDATA/server.crt'
ssl_key_file = '$PGDATA/server.key'
ssl_min_protocol_version = 'TLSv1.3'
CONF

# Verzeichnis fuer den Tablespace "rezeptspace" (siehe create-db.sql)
mkdir -p "$tablespace"

psql --set=ON_ERROR_STOP=1 --dbname=postgres --username=postgres --file="$init/sql/create-db.sql"
psql --set=ON_ERROR_STOP=1 --dbname=rezept --username=rezept --file="$init/sql/create-schema.sql"
psql --set=ON_ERROR_STOP=1 --dbname=rezept --username=rezept --file="$init/sql/create-table.sql"
# COPY liest die CSV-Dateien auf dem Server und braucht deshalb Administrationsrechte
psql --set=ON_ERROR_STOP=1 --dbname=rezept --username=postgres --file="$init/sql/copy-csv.sql"
