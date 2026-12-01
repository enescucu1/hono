# Keycloak für die lokale Entwicklung

Diese Compose-Konfiguration startet Keycloak mit PostgreSQL. Die Anwendung
erreicht Keycloak unter `https://localhost:8843`; die Keycloak-Weboberfläche
ist ebenfalls dort verfügbar. Die Konfiguration in `src/config/config.toml`
verwendet den Realm `javascript` und den Client `javascript-client`.

## PostgreSQL vorbereiten

Das Compose-File bindet den PostgreSQL-Dienst aus
`extras\compose\postgres\compose.yml` ein. Zuerst müssen die dort beschriebenen
PostgreSQL-Volumes eingerichtet sein. Dann Keycloak zusammen mit PostgreSQL
starten:

```powershell
cd extras\compose\keycloak
docker compose up -d postgres
```

In PostgreSQL Datenbank, Benutzer und Schema für Keycloak anlegen. Beim
`CREATE USER` das Passwort interaktiv mit `\password keycloak` setzen. Es muss
dem später in `.env` gesetzten `KC_DB_PASSWORD` entsprechen.

```powershell
docker compose exec postgres psql --username postgres --dbname postgres
```

In `psql`:

```sql
CREATE USER keycloak;
\password keycloak
CREATE DATABASE keycloak OWNER keycloak;
\q
```

Danach das Schema erstellen:

```powershell
docker compose exec postgres psql --username keycloak --dbname keycloak
```

```sql
CREATE SCHEMA keycloak AUTHORIZATION keycloak;
\q
```

## TLS und Zugangsdaten vorbereiten

Lege ein für die lokale Keycloak-URL geeignetes Zertifikat und den dazugehörigen
privaten Schlüssel in `extras\compose\keycloak\tls` ab:

- `certificate.crt`
- `key.pem`

Der private Schlüssel darf nicht ins Repository übernommen werden. Er ist in
`.gitignore` ausgeschlossen. Die Compose-Datei erwartet die beiden Dateien im
externen Volume `kc_tls` unter den Namen `kc_cert` und `kc_key`.

Volumes erstellen:

```powershell
docker volume create kc_data
docker volume create kc_tls
```

TLS-Dateien mit dem Keycloak-Image ins Volume kopieren und Berechtigungen für
den Container-Benutzer setzen:

```powershell
cd extras\compose\keycloak
docker run --rm -it -u 0:0 --entrypoint "" `
  -v kc_tls:/opt/keycloak/tls -v .\tls:/tmp/tls:ro `
  dhi.io/keycloak:26.8.1-debian13 bash
```

In der Container-Shell:

```bash
cp /tmp/tls/certificate.crt /opt/keycloak/tls/kc_cert
cp /tmp/tls/key.pem /opt/keycloak/tls/kc_key
chown -R nonroot:nonroot /opt/keycloak/tls
chmod 400 /opt/keycloak/tls/*
chmod 500 /opt/keycloak/tls
exit
```

Erstelle im Ordner `extras\compose\keycloak` eine lokale, nicht versionierte
`.env`-Datei mit den beiden Zugangsdaten:

```dotenv
KC_BOOTSTRAP_ADMIN_PASSWORD=<temporäres-Keycloak-Admin-Passwort>
KC_DB_PASSWORD=<Passwort-des-keycloak-Datenbankbenutzers>
```

Das zweite Passwort muss mit dem zuvor für PostgreSQL gesetzten Passwort
übereinstimmen. `.env` wird von Git ignoriert; keine echten Zugangsdaten
einchecken.

## Keycloak starten und konfigurieren

```powershell
cd extras\compose\keycloak
docker compose up -d
docker compose ps
```

Die Compose-Datei legt den temporären Administrator `tmp` an. Sein Passwort
steht in `KC_BOOTSTRAP_ADMIN_PASSWORD`. Nach dem ersten Login unter
<https://localhost:8843>:

1. Den Realm `javascript` erstellen.
2. Den Client `javascript-client` anlegen und
   **Direct access grants** aktivieren.
3. Die Client-Rollen `admin` und `user` anlegen.
4. Benutzer für die Anwendung erstellen und ihnen die passende Client-Rolle
   zuweisen.
5. Das Client-Secret unter **Clients → javascript-client → Credentials**
   auslesen und als `CLIENT_SECRET` in der `.env`-Datei im Repository-Root
   hinterlegen.

Die Anwendung verwendet für den lokalen Zugriff Realm `javascript`, Client
`javascript-client` und Port `8843`. Der Health-Endpunkt von Keycloak ist über
<https://localhost:9990/health/ready> erreichbar.

## Beenden

```powershell
cd extras\compose\keycloak
docker compose down
```

Die Volumes `kc_data` und `kc_tls` bleiben dabei erhalten. Sie enthalten
Keycloak-Daten bzw. TLS-Dateien und werden nicht automatisch gelöscht.