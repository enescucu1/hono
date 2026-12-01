# Notizen zur Aufgabe 3: Appserver mit Hono, TypeScript und Drizzle

Gruppe 2, Enes Cubukcu und Sai Kujala. GitHub: `https://github.com/enescucu1/hono` (öffentlich).
Zeiterfassung (nur Enes) und Projektplan (Sai und Enes) stehen in `SWE_Enes_Cubukcu_Zeiterfassung_Planung_Aufgabe3.xlsx` (wie bei Aufgabe 1).

Letzter Stand: 29.11.2026, abends (Enes)

## Übergabe an Sai: Vitest-Integrationstests

Sai macht als Nächstes die **Integrationstests mit Vitest** für die REST-Schnittstelle (Folie: "Vitest mit Fetch API für Integrationstests"). Der REST-Teil ist fertig, die Routen stehen im Abschnitt "REST-Schnittstelle".

Ab dem 11.11. liegen auch alle **übrigen offenen Themen** bei Sai (Docker, k6, Dokumentation, SonarQube, GitHub Actions mit Vitest und weitere), siehe Abschnitt "Offen" am Ende. Der Anwendungscode (REST, GraphQL, Keycloak, Health, Prometheus) ist fertig.

**Stand 30.11. (Enes):** Vitest 5.1.0 mit `@vitest/ui` und `@vitest/coverage-istanbul` ist installiert, `vitest.config.mts` hat das Projekt `unit` (`test/unit/**/*.test.mts`, reine Logik ohne Server, DB und Keycloak) und die Scripts `test`, `test:watch`, `test:ui` und `test:coverage` gibt es. Die 57 Unit-Tests prüfen `createPage`, `parseVersion` (ETag), die Suchkriterien, die Rezept-Validierung, Problem Details, `readJson` und die CORS-Konfiguration. Sie laufen in der CI mit. **Integrationstests** (30.11.): zweites Projekt `integration` in `vitest.config.mts` (`globalSetup` prüft den Server und lädt die DB über `POST /dev/db_populate` neu, Testdateien laufen nacheinander) mit Tests für REST (`GET-id`, `GET-queryparam` inkl. QUERY, `POST`, `PUT`, `DELETE`), GraphQL (Query, Mutation) und Health. Voraussetzung: PostgreSQL, Keycloak, Mailpit und `pnpm run dev` laufen. Aufruf: `pnpm run test:integration`, alles zusammen mit `pnpm run test:all`. `pnpm test` führt nur die Unit-Tests aus (laufen in der CI). Die Schritte 1 bis 4 unten sind damit erledigt.

### Vorher prüfen

- [x] Pull Request #4 (POST) und #5 (PUT, DELETE, ETag) sind in `main` gemergt (7.11., die Konflikte in drei Dateien waren gelöst)
- [ ] Nach `git checkout main` und `git pull` enthält `src/rezept/router/rezept-write-router.mts` die Routen `PUT` und `DELETE` (zum Beispiel mit `Select-String "put|delete" src\rezept\router\rezept-write-router.mts`)
- [ ] Projekt eingerichtet (Abschnitt "Projekt einrichten") und `pnpm run dev` läuft, `https://localhost:3000/rest/20` liefert das Rezept "Pfannkuchen" (HTTPS, die Zertifikatswarnung im Browser bestätigen)
- [ ] Nach `git pull` einmal `pnpm i` ausführen: seit dem 8.11. gibt es die neuen Pakete `graphql`, `graphql-yoga`, `nodemailer`, `c12`, `pino` und `pino-pretty`
- [ ] Den privaten Schlüssel `key.pem` aus der `hono.zip` des Dozenten nach `src/config/tls/key.pem` kopieren. Er steht in der `.gitignore` und ist nicht im Repository. Ohne ihn startet der Server nicht
- [ ] Optional: Mailpit läuft (Abschnitt "Starten und Beenden"). Ohne Mailpit steht beim Anlegen eines Rezepts ein Fehler im Log, die Antwort ist trotzdem 201

### Vorgehen

1. Branch `feature/vitest-integration` von `main` (erledigt: Vitest ist schon eingerichtet, siehe oben)
2. Vitest installieren: erst mit `pnpm view vitest version` die aktuelle Version ansehen (am 7.11. war `latest` 5.1.0), dann `pnpm add -D vitest@<Version>`. Die `hono.zip` des Dozenten nutzt `vitest` 5.1.0 mit `@vitest/ui` und `@vitest/coverage-istanbul` 5.1.0, `axios` 1.21.0 und `vite` 8.3.6, das läuft dort mit Node 26 und TypeScript 7.1 beta
3. Konfiguration `vitest.config.mts` im Wurzelverzeichnis, Vorlage ist die Datei aus der `hono.zip` (sie setzt auch `NODE_TLS_REJECT_UNAUTHORIZED=0` für das selbst-signierte Zertifikat). Vitest verlangt dort einen Default-Export, deshalb die Zeile `// oxlint-disable-next-line import/no-default-export` davor. Ob die Datei in die `include`-Liste der `tsconfig.json` gehört, zeigt `pnpm run tsc`. In der `hono.zip` steht sie dort nicht und `drizzle.config.ts` steht jetzt in `ignorePatterns` von Oxlint
4. In der `package.json` das Script `test` ersetzen (steht dort noch `echo Keine Tests`), zum Beispiel durch `vitest run`
5. Testdateien wie in der `hono.zip` in `test/integration/rest/` (und `test/integration/graphql/`), passend zum Override in `oxlint.config.mts` (`test/integration/*/*.test.mts`), zum Beispiel `GET-id.test.mts`, `GET-queryparam.test.mts`, `POST.test.mts`, `PUT.test.mts` und `DELETE.test.mts`. Vorlage sind die gleichnamigen Tests des Dozenten für Buch
6. Wie üblich: `pnpm exec oxfmt`, `pnpm run lint`, `pnpm run tsc`, dann Commit, Pull Request, Enes mergt

### Regeln für die Tests (aus `oxlint.config.mts`)

- `import { describe, expect, test } from 'vitest'` (nicht die Globals nutzen, die Regel `no-importing-vitest-globals` ist aus, aber das Projekt importiert explizit)
- `test` statt `it` in `describe`-Blöcken (`vitest/consistent-test-it`)
- Als Hooks nur `beforeAll` und `beforeEach` (`vitest/no-hooks`)
- `expect.assertions(n)` bei Tests mit `expect` in einer Schleife (`vitest/prefer-expect-assertions`)
- Statuscodes wie 200, 201, 204, 304, 404, 412, 422, 428 sind für `no-magic-numbers` erlaubt, andere Zahlen als `const` benennen

### Wie die Tests ablaufen sollen

- Die Tests rufen den **laufenden** Server auf `https://localhost:3000` auf. Voraussetzung: PostgreSQL und `pnpm run dev` laufen (wie bei Aufgabe 1: Backend und Appserver laufen, dann `pnpm test`). Das Zertifikat ist selbst-signiert, deshalb `NODE_TLS_REJECT_UNAUTHORIZED=0` (steht in der `.env` und in der `vitest.config.mts` des Dozenten)
- Der Server erlaubt HTTP/1.1 und HTTP/2. Der Dozent testet mit `axios` und `httpVersion: 2`, die Fetch API (`fetch`, in Node eingebaut) geht auch, spricht aber nur HTTP 1.1
- Antworten sind komprimiert (gzip), der ETag ist dann schwach (`W/"0"`). Der Server akzeptiert das bei `If-Match` und `If-None-Match`, die Tests dürfen den ETag aus dem Header unverändert zurückschicken
- Die DB lässt sich seit dem 11.11. mit `POST /dev/db_populate` (oder der Methode `QUERY`) auf die Seed-Daten zurücksetzen, zum Beispiel in einem `beforeAll` (nur mit `NODE_ENV=development` und `populate = true` in `config.toml`). Die Route braucht seit Keycloak einen Token mit der Rolle `admin` (siehe unten)
- Fehlerantworten haben das Format Problem Details (RFC 9457, vereinfacht wie beim Dozenten): `{ "title": "Not Found", "statusCode": 404, "detail": ... }` mit `Content-Type: application/problem+json`. Bei 422 steht in `detail` das Ergebnis von `z.flattenError` (`formErrors` und `fieldErrors`), sonst ein Text
- **Token:** Schreibende Requests (`POST`, `PUT`, `DELETE`, GraphQL-Mutation `create`) und `/dev/db_populate` brauchen einen Access Token von Keycloak. Die Tests holen ihn mit `POST /auth/token` und dem Body `{ "username": "admin", "password": "p" }` (Antwort mit `access_token` und `expires_in` 1800) und schicken ihn im Header `Authorization: Bearer <Token>`. Einmal pro Testlauf holen, zum Beispiel in `setup.global.mts` wie beim Dozenten. Rolle `admin` darf alles. Der Benutzer `user` (Passwort `p`) darf `POST`, `PUT` und GraphQL `create`, aber weder `DELETE` noch `/dev/db_populate`. Ohne gültigen Token antwortet der Server mit 401, mit fehlender Rolle mit 403. GraphQL meldet beides in `errors` (`extensions.code` gleich `UNAUTHENTICATED` oder `FORBIDDEN`) bei HTTP-Status 200
- Das Client Secret für `POST /auth/token` steht nur in der `.env` des Servers (`CLIENT_SECRET`), die Tests brauchen es nicht und dürfen es nicht kennen. Token und Secret nie in Logs, Fehlermeldungen oder Commits ausgeben
- `204` und `304` haben keinen Body. Header lesen mit `response.headers.get('etag')` und `response.headers.get('location')`
- **Testdaten:** Tests, die Daten ändern (POST, PUT, DELETE), legen sich ihr Rezept selbst per `POST` an (zufällige Rezeptnummer, Format `RZ-` plus 3 bis 6 Ziffern, zum Beispiel `RZ-` plus sechs zufällige Ziffern) und räumen mit `DELETE` auf. Lesetests nutzen die Seed-Rezepte (siehe "Testdaten")
- Beim `POST` (und bei der GraphQL-Mutation `create`) geht eine Mail an Mailpit. Die Tests prüfen die Mail nicht. Läuft Mailpit nicht, ist das für die Tests egal
- Nicht auf Version `0` eines Seed-Rezepts prüfen: Die Version kann durch `beispiele-write.mts` oder durch Tests in Bruno schon erhöht sein

### Testfälle (Vorschlag)

Alles davon wurde von Enes und Claude von Hand (curl und Bruno) gegen die Seed-Daten geprüft. Die Tests selbst sind **noch nicht geschrieben**.

GET (Suche und Einzelabfrage):

- [ ] `GET /rest/1`: 200, JSON mit `id`, `rezeptnummer`, `kosten` als Zahl, `titel.titel` und `zutaten` als Array, Header `etag` (zum Beispiel `"0"`)
- [ ] `GET /rest/1` mit `If-None-Match` gleich dem ETag: 304
- [ ] `GET /rest/4711` und `GET /rest/abc`: 404
- [ ] `GET /rest`: 200, `content` mit höchstens 5 Rezepten, jedes mit `titel`, dazu `page` mit `size` 5, `number` 0 und `totalElements`
- [ ] `GET /rest?titel=suppe`: 200, Titel enthält "suppe" (Groß- und Kleinschreibung egal: `SUPPE` findet dasselbe)
- [ ] `GET /rest?vegetarisch=true&schwierigkeit=EINFACH`: alle Treffer sind vegetarisch und `EINFACH`
- [ ] `GET /rest?page=2&size=3`: `content` hat höchstens 3 Rezepte, `page.size` ist 3, `page.number` ist 1 (ab 0 gezählt), `page.totalElements` und `page.totalPages` passen
- [ ] `QUERY /rest` mit JSON-Body `{ "titel": "suppe", "vegetarisch": true, "page": 1, "size": 5 }`: 200 wie bei `GET`. Body kein JSON (`Content-Type: text/plain`): 400. Unbekannte Property oder `size` über 20: 422
- [ ] `GET /rest?titel=gibtesnicht`: 404
- [ ] Ungültige Suche: `?schwierigkeit=XXX`, `?titl=suppe` (Tippfehler), `?size=100`, `?seite=2` (alter Name), `?vegetarisch=vielleicht`: jeweils 422

POST:

- [ ] Gültiger Body mit allen Feldern: 201, Header `location`, `GET` auf diese Adresse liefert 200 mit Titel und Zutaten
- [ ] Minimaler Body (nur Pflichtfelder): 201
- [ ] Gleiche Rezeptnummer noch einmal: 422
- [ ] Ungültige Daten (Rezeptnummer `XY-1`, Bewertung 9, Kosten -1, Zubereitungszeit 0, leerer Titel, leere Zutatenliste): 422
- [ ] Kein JSON im Body: **400** (`title` ist `Bad Request`). Ein Test kann das nur mit `Content-Type: text/plain` senden, bei `application/json` verpackt zum Beispiel Bruno einen ungültigen Text selbst als JSON-String. Unbekannte Property: 422

PUT (immer mit `If-Match`):

- [ ] Ohne `If-Match`: 428
- [ ] `If-Match` in falscher Form (`abc`): 412. Veraltete Version: 412
- [ ] Ungültiger Body: 422. `rezeptnummer` im Body: 422
- [ ] Unbekannte ID mit korrektem Header: 404
- [ ] Richtige Version: 204 und Header `etag` mit Version plus 1
- [ ] Danach `GET`: neue Version, neuer Titel, neue Zutaten, nicht angegebene optionale Werte `null`
- [ ] Dasselbe `PUT` noch einmal mit der alten Version: 412

DELETE:

- [ ] `DELETE /rest/<id>`: 204, danach `GET` 404
- [ ] Noch einmal und `DELETE /rest/abc`: jeweils 204

GraphQL (optional, wenn Zeit bleibt, Vorlage ist der Bruno-Ordner `GraphQL`):

- [ ] `POST /graphql` mit `{ rezept(id: 20) { id titel { titel } zutaten { bezeichnung } } }`: 200, `data.rezept.id` ist 20, drei Zutaten
- [ ] `rezept(id: 4711)`: 200 und `data.rezept` ist `null`
- [ ] `rezepte(suchkriterien: { vegetarisch: true, schwierigkeit: EINFACH })`: alle Treffer vegetarisch und `EINFACH`
- [ ] `rezepte(suchkriterien: { groesse: 100 })`: 200, aber `errors[0].extensions.code` ist `BAD_USER_INPUT`
- [ ] Mutation `create` mit gültigen Daten: `data.create.id` ist eine Zahl (danach per `DELETE /rest/<id>` aufräumen). Mit vorhandener Rezeptnummer oder ungültigen Daten: `BAD_USER_INPUT`

Token und Rollen (neu seit dem 11.11., Bruno-Ordner `Auth` und `REST > Rollen`):

- [ ] `POST /auth/token` mit `admin` und `p`: 200, `access_token` (drei Teile mit Punkt), `expires_in` zwischen 1790 und 1800, `refresh_expires_in` zwischen 3590 und 3600, `Cache-Control: no-store` (nicht auf genau 1800 prüfen, siehe Stolpersteine)
- [ ] Falsches Passwort: 401 als Problem Details. Body ohne `username`: 422. Body kein JSON: 400
- [ ] `POST /rest` ohne Token: 401 mit Header `WWW-Authenticate: Bearer`. Mit kaputtem Token (`kein.gueltiger.token`): 401
- [ ] `POST /rest` als `user`: 201. `DELETE /rest/:id` als `user`: 403. `DELETE` als `admin`: 204
- [ ] GraphQL `create` ohne Token: `errors[0].extensions.code` gleich `UNAUTHENTICATED`. Mutation `token` mit `admin`: `data.token.access_token`
- [ ] `POST /dev/db_populate` ohne Token: 401, als `user`: 403, als `admin`: 200
- [ ] GraphQL `update` als `user`: `data.update.version` ist 1. Mit alter Version noch einmal: `BAD_USER_INPUT`. `delete` als `user`: `FORBIDDEN`, als `admin`: `success` ist `true`, danach `false`

## Projekt einrichten (für Sai)

Pfad wie bei Enes `C:\workspace\javascript\...` (nicht in einem Pfad mit Leerzeichen).

1. **Voraussetzungen:** Docker Desktop, Git, Node mindestens 26.13 (ZIP, entpackt in `C:\Zimmermann\node`, siehe "Node und pnpm aktualisieren"), pnpm mindestens 12.19 (Skript des Dozenten mit `$env:PNPM_VERSION = 'next-12'`, am 11.11. war das 12.20.0), Bun optional. Mit älteren Versionen laufen Projekt und Tests, es erscheint nur eine Warnung
2. **Klonen:** `git clone https://github.com/enescucu1/hono.git`, dann `cd hono`
3. **Pakete:** `pnpm i`. Den Hinweis "Agent skills awaiting approval: drizzle-kit" ignorieren, kein `pnpm approve`
4. **`.env` anlegen** (nicht im Repository, jeder hat seine eigene): `Copy-Item .env.example .env` und die Werte eintragen (Vorlage `.env.example` seit 30.11.). Inhalt nach dem Vorbild von `ReadMe.drizzle.md` und `ReadMe.vscode.md`:
   - `NODE_ENV=development`
   - `NODE_TLS_REJECT_UNAUTHORIZED=0`
   - `DATABASE_URL` und `DATABASE_URL_ADMIN` (nur noch für `drizzle-kit`, der Appserver liest die DB-Daten aus `src/config/config.toml`) für die Datenbank `rezept` mit Schema `rezept`, User `rezept` bzw. `postgres`, `sslnegotiation=direct` und `sslcert=src/config/postgresql/server.crt`. Das Passwort des Users `rezept` steht in `extras/compose/postgres/init/rezept/sql/create-db.sql`
5. **PostgreSQL mit der Datenbank `rezept`:**
   - Wer PostgreSQL aus Aufgabe 1 schon hat (Volumes `pg_data`, `pg_init`, `pg_tablespace`), baut **keinen** zweiten Container auf (gleicher Containername und Port 5432). Nur `init/rezept` ins Volume `pg_init` kopieren und das Verzeichnis `/tablespace/rezept` anlegen. Dafür im Ordner `extras\compose\postgres` den folgenden Befehl ausführen und `<Image>` durch ein lokal vorhandenes Postgres-Image ersetzen (Enes: `postgres:19beta4-trixie`):

     ```powershell
     docker run --rm -u 0 --entrypoint '' `
       -v pg_init:/init -v pg_tablespace:/tablespace -v ./init:/tmp/init:ro `
       <Image> bash -c "cp -r /tmp/init/rezept /init/; mkdir -p /tablespace/rezept; chown -R postgres:postgres /init /tablespace; chmod 400 /init/rezept/sql/* /init/rezept/csv/*; ls -lR /init/rezept"
     ```

   - Postgres starten (`docker compose up -d`, warten bis `healthy`) und im selben Ordner die Datenbank anlegen. Passwörter: das eigene für `postgres`, das aus `create-db.sql` für `rezept`:

     ```powershell
     docker compose exec postgres psql --dbname=postgres --username=postgres --file=/init/rezept/sql/create-db.sql
     docker compose exec postgres psql --dbname=rezept --username=rezept --file=/init/rezept/sql/create-schema.sql
     docker compose exec postgres psql --dbname=rezept --username=rezept --file=/init/rezept/sql/create-table.sql
     docker compose exec postgres psql --dbname=rezept --username=postgres --file=/init/rezept/sql/copy-csv.sql
     ```

     Erwartet: `COPY 9`, `COPY 9`, `COPY 19`
   - Wer noch keinen Postgres hat: `extras/compose/postgres/ReadMe.md` durcharbeiten und überall `buch` durch `rezept` ersetzen
6. **Schlüssel für HTTPS:** `key.pem` aus der `hono.zip` des Dozenten (`src/config/tls/key.pem`) in das Verzeichnis `src/config/tls` des Projekts kopieren. Das Zertifikat `certificate.crt` liegt schon im Repository
7. **Keycloak** (seit dem 11.11. nötig für alle schreibenden Requests): Abschnitt "Keycloak einrichten" unten durcharbeiten, dann in der `.env` die Zeile `CLIENT_SECRET=...` ergänzen. Ohne diese Zeile startet der Appserver nicht
8. **Prüfen:** `pnpm run lint` und `pnpm run tsc` ohne Fehler, dann `pnpm run dev` und im Browser `https://localhost:3000/rest/20` (die Zertifikatswarnung bestätigen)

## Node und pnpm aktualisieren

Seit dem 11.11. verlangt das Projekt Node `^26.13.0` und pnpm `^12.19.0` (`devEngines` und `engines` in `package.json`, am 11.11. mit Node 26.13.1 und pnpm 12.20.0 getestet). Das Lockfile hat das Format v13 (`lockfile: format: v13` in `pnpm-workspace.yaml`, Anleitung des Dozenten im ILIAS-Forum).

1. **Node** (ZIP, kein Installer): Alle Terminals und VS Code schließen. Das ZIP `node-vX-win-x64.zip` von `https://nodejs.org/dist/vX/` laden und den SHA-256-Wert mit `SHASUMS256.txt` aus demselben Ordner vergleichen (`Get-FileHash`). Den Ordner `C:\Zimmermann\node` umbenennen (Sicherung), das ZIP in `C:\Zimmermann\` entpacken und den Ordner `node-vX-win-x64` in `node` umbenennen. `PATH` ändert sich nicht. Prüfen mit `node -v`
2. **pnpm:** `$env:PNPM_VERSION = 'next-12'` und `Invoke-WebRequest https://get.pnpm.io/install.ps1 -UseBasicParsing | Invoke-Expression`, danach in einem neuen Terminal `pnpm -v`. Das Skript wird im Hochschulnetz blockiert
3. **Projekt:** in `package.json` **beide** pnpm-Angaben auf `^12.19.0` setzen (`devEngines.packageManager.version` und `engines.pnpm`), `node_modules` und `pnpm-lock.yaml` löschen, `pnpm i`, danach `pnpm run fmt:check`, `pnpm run lint`, `pnpm run tsc` und `pnpm audit`. Bei exakt gesetzten Versionen (`saveExact: true`) bleiben die direkten Abhängigkeiten gleich, nur die Unterabhängigkeiten werden neu aufgelöst

## Starten und Beenden

Reihenfolge zum Starten:

1. Docker Desktop starten
2. PostgreSQL: Enes startet ihn aus dem FastAPI-Ordner (`cd C:\workspace\python\fastapi\extras\compose\postgres`, dann `docker compose up -d`), siehe "Projekt einrichten"
3. Keycloak: `cd C:\workspace\python\fastapi\extras\compose\keycloak`, dann `docker compose up -d`. Dieser Compose-Ordner startet PostgreSQL mit, Schritt 2 entfällt dann. Keycloak braucht nach dem Start etwa eine Minute (`docker compose logs keycloak --tail 5`, bis `Bootstrap completed` erscheint)
4. Mailpit (optional, nur für die Mail beim Anlegen): der Compose-Ordner `mailpit` aus Aufgabe 1 (`docker compose up -d`). Im Repository `hono` gibt es dafür noch keinen Compose-Ordner (steht unter "Offen")
5. Appserver im Projektordner: `pnpm run dev`, warten auf `Der Appserver laeuft auf https://localhost:3000`. Das Log steht in der Konsole und in `log/server.log` (nicht im Repository)

Alternativ läuft der Appserver als **Container** (Schritt 5 entfällt): Image bauen (`docker build --tag rezept:2026.10.1 .`), dann im Ordner `extras\compose\rezept` `docker compose up`. Voraussetzungen und Aufbau stehen oben in `extras/compose/rezept/compose.yml`: PostgreSQL, Keycloak und Mailpit laufen schon (Schritte 2 bis 4), `CLIENT_SECRET` und `NODE_TLS_REJECT_UNAUTHORIZED=0` stehen in der `.env` im Projektordner, der Schlüssel `src/config/tls/key.pem` existiert. Die Konfiguration im Container steht in `extras/compose/rezept/config.toml` (Hosts `postgres`, `keycloak` Port 8443, `mail`). Der Container läuft mit `NODE_ENV=production`, also ohne `/dev/db_populate`.

Beenden: Appserver mit Strg+C, dann `docker compose down` in den Compose-Ordnern. Die Daten bleiben in den Volumes erhalten.

Adressen:

- REST: `https://localhost:3000/rest` (HTTPS mit selbst-signiertem Zertifikat, in Bruno ist die SSL-Prüfung aus)
- GraphQL: `https://localhost:3000/graphql` (im Browser öffnet sich GraphiQL, nur bei `NODE_ENV=development`)
- Mailpit: Weboberfläche `http://localhost:8025`, SMTP auf Port 1025
- Keycloak: `https://localhost:8843` (Admin-Konsole, Realm `javascript`), Token über den Server: `POST https://localhost:3000/auth/token`
- Health: `https://localhost:3000/health/liveness` und `/health/readiness`, Prometheus-Metriken: `https://localhost:3000/prometheus`
- DB neu laden: `POST https://localhost:3000/dev/db_populate` (nur Entwicklung, braucht `adminPassword` für den User `postgres` in `config.toml`)

## Keycloak einrichten

Wir nutzen den Keycloak aus Aufgabe 1 (Compose-Ordner `keycloak`, Port 8843) mit einem **eigenen Realm `javascript`** und dem Client `javascript-client`, wie in `extras/compose/keycloak/ReadMe.md` der `hono.zip`. Der Realm `python` aus Aufgabe 1 bleibt unberührt. Die Einrichtung im Browser (`https://localhost:8843`, Login mit dem Admin aus Aufgabe 1, Zertifikatswarnung bestätigen):

1. **Manage realms**, **Create realm**, Realm name `javascript`
2. **Clients**, **Create client**: Client ID `javascript-client`, Name `JavaScript Client`. Client authentication **On**, Standard flow, **Direct access grants** und Service account roles anhaken. Root URL `https://localhost:3000`, Valid redirect URIs `*`, Web origins `+`
3. Im Client, Tab **Roles**: Rollen `admin` und `user` anlegen. Tab **Client scopes**, `javascript-client-dedicated`, Tab **Scope**: **Full Scope Allowed** auf On
4. **Users**, **Add user**: `admin` (`admin@acme.com`, Passwort `p`, Temporary Off) mit den Client-Rollen `admin`, `manage-users`, `query-users`, `realm-admin` und `view-users`. Dann `user` (`user@acme.com`, Passwort `p`, Temporary Off) mit der Client-Rolle `user`. Bei beiden muss "Required user actions" leer sein
5. **Realm settings**: Tab Sessions, SSO Session Idle `1 Hours`. Tab Tokens, Access Token Lifespan und Access Token Lifespan For Implicit Flow `30 Minutes`. Jeweils **Save** und danach prüfen, ob der Wert wirklich gespeichert ist
6. **Client Secret:** Clients, `javascript-client`, Tab Credentials, Client Secret. Den Wert in die `.env` im Projektordner schreiben (`CLIENT_SECRET=...`, ohne Leerzeichen um das `=`). Die `.env` ist nicht im Repository
7. **Prüfen:** Im Browser `https://localhost:8843/realms/javascript/.well-known/openid-configuration` zeigt JSON. Dann mit dem Server: `POST https://localhost:3000/auth/token` mit `{ "username": "admin", "password": "p" }` liefert `expires_in` 1800. Im Token steht die Rolle unter `resource_access.javascript-client.roles`

Bruno braucht ein Environment `rezept` mit vier Variablen (Werte nicht im Repository): `clientId` (`javascript-client`), `username` (`admin`), `clientSecret` (Secret aus Keycloak, als Secret markieren) und `password` (`p`, als Secret markieren). Bei jeder Variable muss der **Haken vor dem Namen** gesetzt sein, sonst ist sie ausgeschaltet.

## Beispiele des Dozenten (hono.zip und drizzle.zip vom 9.11.)

Der Dozent hat im ILIAS-Ordner "Beispiele" eine **komplette Beispielanwendung** (`hono.zip`, Buch) und eine aktualisierte `drizzle.zip` hochgeladen. Wir bauen weiter in unserem Repository und holen uns die fehlenden Teile Schritt für Schritt hinein, in der Reihenfolge der `VORGEHENSWEISE.md` aus der `hono.zip`. Beantwortet sind damit unsere zwei offenen Fragen: Der Dozent nutzt auch Hono 5.0.0-rc.0, und Zertifikat und Schlüssel für HTTPS liegen in `src/config/tls`.

Änderungen in `drizzle.zip` (übernommen am 9.11.): Oxlint 1.92.0, Oxfmt 0.77.0, `tsrs` 0.23.0, `oxlint-tsgolint` entfernt, `drizzle.config.ts` in `ignorePatterns` von Oxlint (mit `@ts-expect-error` in der Datei statt Eintrag in der `tsconfig.json`), `minimumReleaseAgeExclude` für Hono entfernt.

Was die `hono.zip` hat und wie weit wir sind:

| Teil | Dozent | Wir |
|---|---|---|
| REST, GraphQL, Mail, ETag | ja | ja |
| HTTPS mit HTTP/2 und TLS 1.3 | ja | ja (9.11.) |
| Konfiguration in `config.toml` (`c12` und Zod) | ja | ja (9.11.) |
| Pino-Logging, Antwortzeit, Request-Log | ja | ja (9.11.) |
| Banner beim Start (figlet, Umgebung, Routen) | ja | ja (29.11.) |
| Security-Header, CORS, Komprimierung | ja | ja (9.11.) |
| Fehlerformat Problem Details (RFC 9457) mit zentralem Error-Handler | ja | ja (11.11.) |
| `/dev/db_populate` (DB neu laden), Dev-Router | ja | ja (11.11., mit Rolle `admin`, nur in der Entwicklung) |
| Keycloak mit `jose`, Token-Route, Rollen | ja | ja (11.11., Token-Route `/auth/token`, Rollen `admin` und `user` für REST und GraphQL) |
| Health (liveness, readiness), Prometheus | ja | ja (11.11., die Readiness prüft zusätzlich die DB) |
| Suche mit `page`, `size`, Page-Antwort und der Methode `QUERY` | ja | ja (29.11.) |
| File Upload und Download | ja | entfällt im Modell Rezept |
| Unit-Tests und Integrationstests mit Vitest | ja | ja (30.11.: 57 Unit-Tests und 66 Integrationstests in der CI, lokal `pnpm run test:integration`) |
| Dockerfile (mehrere Varianten), `docker-bake.hcl`, Compose für App, Mailpit, Keycloak, SonarQube, Prometheus | ja | Dockerfile (ein Image, Build am 29.11. geprüft) und Compose für App, Mailpit, Keycloak, SonarQube, Prometheus mit Grafana und `backend` (30.11.) ja; `Dockerfile.bun`, `Dockerfile.trixie` und `docker-bake.hcl` offen |
| Lasttests mit k6, AsciiDoc und PlantUML, Typedoc | ja | k6, Projekthandbuch mit AsciiDoc und PlantUML sowie Typedoc ja (30.11.) |

## Stand der Arbeit

### Gemergte Pull Requests

| Nr. oder Branch | Inhalt |
|---|---|
| #1 | Rezept-Datenbank (SQL, CSV, ER-Diagramm), Drizzle-Schema und Relations, Beispiele, Lint und Notizen |
| #2 | Hono-Gerüst: `src/config`, `src/rezept/service`, `src/rezept/rest`, `src/server.mts`, `GET /rest/:id` |
| #3 | Suche `GET /rest` mit Query-Parametern und Zod |
| #4 | `POST /rest` mit Zod, Anlegen von Rezept, Titel und Zutaten in einer Transaktion |
| #5 | `PUT`, `DELETE` und ETag (If-Match, If-None-Match), dazu die Übergabe-Notizen |
| #6 | GraphQL mit Yoga (Query `rezept` und `rezepte`, Mutation `create`) und Bruno-Ordner `GraphQL` |
| #7 `feature/ci` | GitHub Actions: Oxfmt, Oxlint und tsc (`.github/workflows/ci.yml`) |
| #8 `feature/mail` | E-Mail an Mailpit nach dem Anlegen eines Rezepts (`nodemailer`) |
| #9 `feature/aufraeumen` | Neue Oxlint- und Oxfmt-Versionen, `drizzle.config.ts` wie beim Dozenten |
| #10 `feature/config-https` | Konfiguration in `config.toml` und HTTPS mit TLS 1.3 (HTTP/2) |
| #11 `feature/logging-middleware` | Pino-Logging, Security-Header, CORS, Komprimierung und schwache ETags |
| `feature/fehler-und-populate` | Problem Details als Fehlerformat, zentraler Error-Handler und `/dev/db_populate` (11.11.) |
| `feature/keycloak` | Keycloak mit `jose`: Token-Route `/auth/token`, Rollenprüfung für REST, GraphQL und `/dev/db_populate`, Bruno mit OAuth 2 (11.11.) |
| `feature/graphql-update-delete` | GraphQL-Mutationen `update` (Rolle `admin` oder `user`) und `delete` (Rolle `admin`) mit Bruno (11.11.) |
| `feature/health-prometheus` | Health (`/health/liveness`, `/health/readiness`), Prometheus-Metriken (`/prometheus`) und Fehler-Handler im DB-Pool (11.11.) |
| #16, #17 | Node 26.13, pnpm 12.19 und Lockfile v13, Notizen zur CI (12. und 13.11.) |
| `feature/banner` | Banner beim Start mit Umgebung und Routentabelle (`src/logger/banner.mts`, 29.11.) |
| #18, #19 | Banner und Lockfile-Reparatur (neue pnpm-Einstellungen), Struktur wie beim Dozenten (29.11.) |
| `feature/suche-page` | Suche wie beim Dozenten: `page` und `size`, Antwort als Page, Methode `QUERY` auf `/rest`, Bruno angepasst (29.11.) |
| `feature/dockerfile` | Dockerfile von Sai auf `rezept` umgestellt (Image-Tag, OCI-Labels), `name` in `package.json` (29.11.) |
| `feature/compose` | Compose-Ordner `extras/compose/rezept`: Image `rezept:2026.10.1` als Container im Netzwerk `acme-network` mit `config.toml` für den Container (30.11.) |
| `feature/struktur` | Dateistruktur wie beim Dozenten: `index.mts` statt `server.mts`, `router/`, `validation/`, Dateinamen `rezept-router.mts`, `rezept-write-router.mts`, `rezept-service.mts`, `rezept-write-service.mts`, `sendmail.mts` (29.11.) |
| #24 `feature/vitest` | Vitest 5.1 mit Unit-Tests (54 Tests), Abdeckung mit Istanbul und Unit-Tests in der CI (30.11.) |
| #25 `feature/vitest-integration` | Integrationstests mit Vitest für REST und GraphQL gegen den laufenden Server, 66 Tests (30.11.) |
| #26 `feature/k6-sonar` | k6-Lasttest (`pnpm run k6`) und SonarQube-Anbindung (`pnpm run sonar`) (30.11.) |
| `feature/doku` | Projekthandbuch mit AsciiDoctor und PlantUML (`pnpm run asciidoctor`), ER-Diagramm an das Drizzle-Schema angepasst, Typedoc (`pnpm run typedoc`) (30.11.) |
| #28 `feature/ci-integration` | GitHub Actions: zweiter Job `integration` mit PostgreSQL (TLS, Testdaten), Keycloak (Realm-Import) und Appserver, führt `pnpm run test:integration` aus (30.11.) |
| #29 `feature/sonar-fix` | SonarQube-Lauf: unbehandeltes Promise im SIGINT-Handler behoben, `test:coverage` nur für `unit` (30.11.) |
| #30 `feature/sonar-doku` | Healthcheck der SonarQube-Compose-Datei ohne `wget`, NOTIZEN.md und Handbuch zu SonarQube (30.11.) |
| #31 `feature/cors-fix` | Code-Review: CORS-Optionen hießen `allowedHeaders` und `exposedHeaders`, Hono kennt nur `allowHeaders` und `exposeHeaders`. Korrigiert, `QUERY` erlaubt, `If-None-Match` statt `If-Not-Match`, Unit-Test dazu (30.11.) |
| `feature/compose-backend` | Compose-Ordner `mailpit`, `keycloak`, `prometheus-grafana` und `backend` aus der `hono.zip`, angepasst an `rezept` und den Realm `javascript` (30.11.) |

### REST-Schnittstelle

Server: `https://localhost:3000` (HTTPS mit selbst-signiertem Zertifikat).

| Methode und Pfad | Erfolg | Fehler |
|---|---|---|
| `GET /rest?titel&schwierigkeit&vegetarisch&page&size` | 200 mit `{ content, page: { size, number, totalElements, totalPages } }`, `content` mit Titel je Rezept, 5 pro Seite (maximal 20), sortiert nach ID. `page` zählt ab 1, `page.number` in der Antwort ab 0 (wie beim Dozenten) | 404 keine Treffer, 422 ungültige oder unbekannte Parameter (alle als Problem Details) |
| `QUERY /rest` mit JSON-Body (dieselben Kriterien) | wie `GET /rest`, `vegetarisch` ist dort ein Boolean | 400 (kein gültiges JSON), 404, 422 |
| `GET /rest/:id` | 200 mit Titel und Zutaten, Header `ETag: "<Version>"`, 304 bei passendem `If-None-Match` | 404 |
| `POST /rest` | 201 ohne Body, Header `Location` | 400 (kein gültiges JSON), 401 (Token fehlt oder ungültig), 403 (Rolle fehlt), 422 (ungültige Daten, unbekannte Property, doppelte Rezeptnummer) |
| `PUT /rest/:id` mit `If-Match: "<Version>"` | 204, Header `ETag` mit neuer Version | 400 (kein gültiges JSON), 401, 403, 404, 412 (falsche Form oder veraltete Version), 422, 428 (Header fehlt) |
| `DELETE /rest/:id` | 204, immer, auch wenn es das Rezept nicht gibt | 401, 403 |
| `POST /auth/token` (auch `QUERY`) mit `{ username, password }` | 200 mit `access_token`, `expires_in`, `refresh_token`, `refresh_expires_in` | 400, 401 (falsche Zugangsdaten), 422, 503 (Keycloak nicht erreichbar) |
| `GET /health/liveness` | 200 `{ "status": "up" }` (ohne Token) | |
| `GET /health/readiness` | 200 `{ "status": "up" }`, wenn die DB antwortet (ohne Token) | 503 als Problem Details, wenn die DB nicht erreichbar ist |
| `GET /prometheus` | 200, Metriken im Textformat für Prometheus (ohne Token) | |

Berechtigungen: `GET` ist offen. `POST` und `PUT` brauchen die Rolle `admin` oder `user`, `DELETE` und `/dev/db_populate` die Rolle `admin`. Der Token kommt im Header `Authorization: Bearer <Token>`. Fehler sind Problem Details, bei 401 mit dem Header `WWW-Authenticate: Bearer`.

Beispiel für den Body von `POST` (bei `PUT` ohne `rezeptnummer`):

```json
{
  "rezeptnummer": "RZ-200",
  "bewertung": 4,
  "schwierigkeit": "MITTEL",
  "kosten": 12.5,
  "zubereitungszeit": 40,
  "vegetarisch": true,
  "datum": "2026-03-01",
  "quelle": "https://beispiel.de/rezept",
  "schlagwoerter": ["SUPPE", "TEST"],
  "titel": { "titel": "Kuerbissuppe", "untertitel": "Mit Ingwer" },
  "zutaten": [
    { "bezeichnung": "Kuerbis", "menge": 800, "einheit": "g" },
    { "bezeichnung": "Ingwer", "menge": 1.5, "einheit": "Stueck" }
  ]
}
```

Pflicht sind `rezeptnummer` (Format `RZ-123`), `bewertung` (0 bis 5), `kosten`, `zubereitungszeit` (Minuten), `titel.titel` und mindestens eine Zutat. Optional sind `schwierigkeit`, `vegetarisch` (Standard `false`), `datum`, `quelle`, `schlagwoerter` und `titel.untertitel`.

### GraphQL-Schnittstelle

Adresse `https://localhost:3000/graphql`, `GET` zeigt im Browser GraphiQL (nur bei `NODE_ENV=development`), `POST` führt Abfragen aus. Schema-first mit GraphQL Yoga: das Schema steht in `rezept-typedefs.mts`, die Resolver in `rezept-resolvers.mts`.

| Operation | Ergebnis |
|---|---|
| Query `rezept(id: Int!)` | das Rezept mit Titel und Zutaten, oder `null` (kein 404) |
| Query `rezepte(suchkriterien)` | Rezepte mit `titel`, `schwierigkeit`, `vegetarisch`, `seite` (Standard 1), `groesse` (Standard 5, maximal 20), ggf. leere Liste |
| Mutation `create(input: RezeptInput!)` | `{ id }` des neuen Rezepts, nur mit Token und der Rolle `admin` oder `user` |
| Mutation `update(input: RezeptUpdateInput!)` | `{ version }`, die neue Versionsnummer. Ersetzt das Rezept wie `PUT` komplett (ohne `rezeptnummer`), nur mit Token und der Rolle `admin` oder `user` |
| Mutation `delete(id: Int!)` | `{ success }`, `true` wenn gelöscht, `false` wenn es die ID nicht gibt (REST antwortet bei `DELETE` immer mit 204). Nur mit Token und der Rolle `admin` |
| Mutation `token(username, password)` | `access_token`, `expires_in`, `refresh_token`, `refresh_expires_in` (Namen wie bei Keycloak mit Unterstrich) |

Fehler (ungültige Suchkriterien oder Rezeptdaten, doppelte Rezeptnummer) stehen bei GraphQL in `errors` mit `extensions.code` gleich `BAD_USER_INPUT` und den Zod-Fehlern in `extensions.details`. Der HTTP-Status ist trotzdem 200. Die Validierung nutzt dasselbe Zod-Schema wie `POST /rest`. Beispiel:

Fehler bei der Anmeldung stehen ebenfalls in `errors`: `UNAUTHENTICATED` (kein gültiger Token oder falsche Zugangsdaten bei `token`), `FORBIDDEN` (Rolle fehlt) und `SERVICE_UNAVAILABLE` (Keycloak nicht erreichbar bei `token`). Die Rollenprüfung kommt in `create` **vor** der Validierung der Eingabe. Der HTTP-Status ist immer 200.

Beim `update` gelten dieselben Regeln wie bei `PUT` mit `If-Match`: `input.version` ist die Version aus dem letzten Lesen. Eine veraltete Version (`Das Rezept wurde zwischenzeitlich geaendert.`) und eine unbekannte ID (`Kein Rezept mit der ID ... gefunden.`) liefern `BAD_USER_INPUT` in `errors`. Falsche Typen oder unbekannte Felder im `input` lehnt GraphQL selbst ab (HTTP-Status 400 von Yoga, noch vor den Resolvern), Wertebereiche prüft Zod (`BAD_USER_INPUT` mit `details`).

```graphql
query {
  rezept(id: 20) {
    id
    titel { titel }
    zutaten { bezeichnung menge einheit }
  }
}
```

### E-Mail an Mailpit

Nach dem Anlegen eines Rezepts (`POST /rest` und Mutation `create`) geht eine Mail "Neues Rezept: ID=..." von `Rezept Server` an `Redaktion` (`src/mail/sendmail.mts`, Absender, Empfänger und Server im Abschnitt `[mail]` von `config.toml`). Die Mail wird erst nach dem COMMIT gesendet. Bei einem Fehler (zum Beispiel Mailpit läuft nicht) wird nur ins Log geschrieben, das Rezept bleibt gespeichert und die Antwort ist 201. Timeout 5 Sekunden.

### Bruno-Collection (extras/bruno/javascript)

Collection `rezept` mit 65 Requests (37 REST, 20 GraphQL, 4 Auth, 3 Admin und 1 Dev) im Stil der Collection `patient` aus Aufgabe 1. Öffnen in Bruno: **Open Collection** und den Ordner `extras\bruno\javascript` wählen. Voraussetzung: PostgreSQL und `pnpm run dev` laufen. Die Adresse steht in der Collection-Variable `baseUrl` (`http://localhost:3000`), eine Environment ist nicht nötig.

- `REST > Suche mit ID`: GET mit ID 1, 20, 30, unbekannter und ungültiger ID, `If-None-Match` (304)
- `REST > Suche mit Suchparameter`: 11 Requests (Alle, Seite 2, Titel, vegetarisch, ungültige Parameter mit 422, kein Treffer mit 404)
- `REST > Neu anlegen`: POST mit zufälliger Rezeptnummer (wiederholbar), doppelte Nummer, ungültige Daten, unbekannte Property, kein JSON (400)
- `Dev`: `DB neu laden` (`POST /dev/db_populate`, mit Token als `admin`), setzt die Seed-Daten zurück
- `Admin`: `Liveness`, `Readiness` und `Prometheus Metriken` (ohne Token, am Ende der Collection, damit in den Metriken schon Requests stehen)
- `Auth`: `POST /auth/token` als `admin` und `user`, falsches Passwort (401), ohne Benutzername (422)
- `REST > Rollen`: ohne Token (401), mit ungültigem Token (401), Anlegen als `user` (201), Löschen als `user` (403), Löschen als `admin` (204)
- `REST > Ändern`: PUT mit `If-Match`, falsche oder fehlende Version, kaputter Header, unbekannte ID, ungültige Daten, Rezeptnummer im Body
- `REST > Löschen`: DELETE für Rezept 50, das neu angelegte Rezept und eine unbekannte ID
- `GraphQL`: Mutationen `update` und `delete` (Requests 14 bis 20): Rezept anlegen, als `user` ändern (Version 1), mit veralteter Version (`BAD_USER_INPUT`), ohne Token (`UNAUTHENTICATED`), Löschen als `user` (`FORBIDDEN`), als `admin` (`success: true`) und noch einmal (`false`)
- `GraphQL`: Rezept 20, unbekannte ID (`null`), alle Rezepte, Suche nach Titel, vegetarisch und `EINFACH`, zu große Seitengröße, Mutation `create` (wiederholbar), doppelte Rezeptnummer, ungültige Daten, danach `DELETE` des neuen Rezepts über REST (Variable `graphqlId`)

Authentifizierung: Die Ordner `Neu anlegen`, `Ändern`, `Löschen` und `Dev` haben OAuth 2 (Password Grant gegen Keycloak, Variablen `clientId`, `username`, `password`, `clientSecret` aus dem Environment `rezept`). Die Requests darin erben das (`auth: inherit`), Bruno holt den Token selbst. Die GraphQL-Mutationen und das Aufräumen in `GraphQL` haben OAuth 2 am Request. Die Requests im Ordner `Rollen` mit dem Benutzer `user` haben die Zugangsdaten (`user`, `p`) am Request, mit eigener `credentials_id`, damit Bruno beide Token nicht verwechselt. Die Collection-Variablen `keycloakUrl`, `realm`, `oidcTokenUrl` und `tokenUrl` stehen in `collection.bru`.

Zusammenhang der Requests: `Vorhandene ID 30` merkt den ETag in der Variable `etag`, die PUT-Requests schicken ihn als `If-Match` und aktualisieren ihn nach Erfolg. `Neues Rezept` merkt die ID aus dem Header `Location` in `neueId` (für `Neu angelegtes Rezept löschen`) und die Rezeptnummer in `rezeptnummer` (für den Request mit doppelter Nummer). Jeder Request hat Assertions. Mit der Bruno-CLI 4.3.0 gegen die Seed-Daten geprüft: 32 von 32 Requests und 48 von 48 Assertions bestanden, auch beim zweiten Durchlauf. Mit dem Ordner `GraphQL` sind es 42 von 42 Requests. Die GraphQL-Requests hat Enes zusätzlich von Hand in Bruno durchlaufen (alle grün).

Die Testfälle für Vitest (siehe oben) entsprechen dieser Collection.

### Code-Struktur

```text
src/
  config/config.toml, config.mts       Konfiguration (c12 und Zod), paths.mts, cors-options.mts
  config/db.mts                        Drizzle-Client mit den Werten aus config.toml
  config/tls/                          certificate.crt (im Repo) und key.pem (nur lokal)
  logger/                              Pino-Logger, Request-Log, Antwortzeit und Banner beim Start
  db/schema.mts, relations.mts         Tabellen und Relationen (titel, zutaten, rezept)
  rezept/router/                       Hono-Router (rezept-router.mts, rezept-write-router.mts), etag.mts, read-json.mts
  rezept/validation/                   Zod-Schemas (rezept-validation.mts, suchkriterien-validation.mts)
  rezept/graphql/                      GraphQL: typedefs, resolvers und Hono-Router mit Yoga
  rezept/service/                      Zugriff auf die DB (Lesen und Schreiben)
  mail/sendmail.mts                    Mail an Mailpit mit nodemailer
  app.mts                              Hono-App mit Middleware und Routen
  index.mts                            startet den HTTPS-Server (wie beim Dozenten, vorher server.mts)
  beispiele.mts, beispiele-write.mts   Beispiele des Dozenten, auf Rezept umgestellt
.github/workflows/ci.yml               GitHub Actions: fmt:check, lint, tsc
```

### Testdaten

Die CSV-Dateien in `extras/compose/postgres/init/rezept/csv` legen 9 Rezepte (IDs 1, 20, 30, 40, 50, 60, 70, 80, 90), 9 Titel und 19 Zutaten an. Rezept 20 hat keinen Untertitel, Rezept 90 keine Schwierigkeit, kein Datum, keine Quelle und keine Schlagwörter (zum Testen von `null`). Danach geänderte Daten (zum Beispiel durch `beispiele-write.mts` oder Bruno) bleiben in der DB, bis man sie neu lädt.

## Entscheidungen

- Beispiel-Domäne: **Rezept** mit Titel (1:1) und Zutat (1:n) statt Buch, Titel und Abbildung
- OR-Mapping mit **Drizzle** statt Prisma (die Folie ist veraltet, Drizzle hat mehr Downloads)
- Package Manager: **pnpm** (nicht npm, performanter), Runtime Node und Bun
- Die PlantUML-Diagramme aus Aufgabe 2 sind in dieser Aufgabe enthalten
- Arbeitsweise im Team: Feature-Branches mit Pull Requests, Enes mergt selbst
- Hono 5.0.0-rc.0 mit `@hono/node-server` 2.1.6, vom Dozenten in `hono.zip` bestätigt
- Suche liefert 404, wenn nichts gefunden wird (wie `GET /rest/:id`). Ungültige Eingaben liefern 422 mit den Fehlern von Zod in `detail`
- `PUT` ersetzt Rezept, Titel und alle Zutaten (nicht angegebene optionale Werte werden `NULL`). Die Rezeptnummer ist unveränderlich
- Optimistische Synchronisation über die Spalte `version` mit `ETag` und `If-Match`
- Rezept, Titel und Zutaten werden beim Anlegen und Ändern in einer Transaktion geschrieben
- GraphQL: **Schema-first** mit `createSchema` aus `graphql-yoga` (keine zusätzliche Bibliothek), `rezept(id)` liefert `null` statt 404, Fehler als `BAD_USER_INPUT` mit HTTP-Status 200. Validierung mit denselben Zod-Schemas wie bei REST, `null`-Werte aus der Mutation werden vor der Prüfung entfernt
- Mail: im Service nach dem COMMIT, damit REST und GraphQL sie gemeinsam nutzen. Ein Mailfehler wird nur protokolliert und verhindert das Anlegen nicht
- Konfiguration: `config.toml` mit `c12` und Zod-Schema (Standardwerte im Schema), Geheimnisse später in der `.env`. Die DB-Daten stehen nicht mehr als Konstanten im Code
- HTTPS: `node:http2` mit TLS 1.3, `allowHTTP1` wegen Bruno. Strg+C schließt den Server und die DB-Verbindungen
- Logging mit Pino (Datei und Konsole). Die Antwortzeit wird mit `performance.now()` gemessen, ohne Temporal-Bibliothek
- ETag und `If-Match`: wegen `hono/compress` ist der ETag komprimierter Antworten schwach (`W/"0"`). Beide Schreibweisen werden akzeptiert (`src/rezept/router/etag.mts`)
- Fehlerformat: Problem Details (`src/problem-details.mts`, wie beim Dozenten mit `title`, `statusCode`, `detail`). Der zentrale Error-Handler in `src/app.mts` gibt 404 für unbekannte Routen, 500 für unerwartete Fehler (nur im Log, nicht in der Antwort) und `HTTPException` unverändert weiter
- Suche (29.11.): Query-Parameter heißen wie beim Dozenten `page` und `size`, die Antwort ist ein Page-Objekt (`content` und `page` mit `size`, `number`, `totalElements`, `totalPages`). Anders als beim Dozenten, der ungültige Werte still auf die Standardwerte setzt, lehnen wir sie mit 422 ab (unbekannte Parameter ebenfalls). Die Anzahl aller Treffer kommt aus einer zweiten Abfrage mit denselben Kriterien (`count`). `QUERY /rest` nimmt dieselben Kriterien als JSON-Body. GraphQL behält die Argumente `seite` und `groesse` und liefert weiter eine Liste
- Kein gültiges JSON im Body ist 400 (Syntaxfehler), ein gültiges JSON mit falschen Daten ist 422 (Inhaltsfehler). Vorher war beides 422 (`src/rezept/router/read-json.mts`)
- `/dev/db_populate` gibt es nur bei `NODE_ENV=development` und `populate = true`. Das SQL läuft in zwei Verbindungen: `drop-table.sql` und `create-table.sql` mit dem normalen User in einer Transaktion, `copy-csv.sql` mit dem Admin-User (`COPY` aus Dateien braucht Rechte). Eine Rollenprüfung fehlt bis Keycloak da ist
- Keycloak: Realm `javascript`, Client `javascript-client`, Rollen `admin` und `user` als **Client-Rollen** (im Token unter `resource_access.javascript-client.roles`). Der Server prüft den Token mit `jose` (`src/security/token-pruefen.mts`): Signatur (RS256, öffentliche Schlüssel von Keycloak per JWKS, zwischengespeichert), Aussteller, Audience `account` und Ablaufzeit. Der Token und das Secret werden nie protokolliert (der Dozent loggt in seiner `keycloak-service.mts` das Passwort, das haben wir bewusst nicht übernommen)
- Fehlerbild: kein oder ungültiger Token ist 401 (REST mit `WWW-Authenticate: Bearer`), fehlende Rolle 403, Keycloak nicht erreichbar bei `/auth/token` 503. Ist Keycloak beim Prüfen eines Tokens nicht erreichbar und die Schlüssel noch nicht zwischengespeichert, ist das ein Fehler im Server (500, nur geloggt). Lesen funktioniert weiter
- REST: Middleware `rolesRequired('admin', 'user')` vor dem Handler (`src/security/roles-required.mts`). GraphQL: Prüfung im Resolver von `create`, **vor** der Validierung. Beide nutzen `pruefeToken`
- GraphQL `update` und `delete`: `update` ersetzt das Rezept komplett und nutzt denselben Service wie `PUT` (`rezept-write-service.mts`, Version prüfen und hochzählen). Beim Dozenten ist `update` ein teilweises Ändern, das haben wir nicht übernommen, damit REST und GraphQL gleich arbeiten. `delete` meldet mit `success`, ob es das Rezept gab
- Health: `GET /health/liveness` (Server läuft) und `GET /health/readiness` (DB antwortet auf `select 1`, sonst 503 als Problem Details). Beide ohne Token, damit Docker oder Kubernetes sie abfragen können. Beim Dozenten ist die Readiness noch ein `TODO`
- Prometheus: `@prometheus-io/client` 0.16.1 wie beim Dozenten (`collectDefaultMetrics`, Zähler `http_requests_total`, Histogramm `http_request_duration_seconds`). Die Middleware `trackMetrics` steht vor den Routen. Das Label `path` ist die **Route** des Handlers (`/rest/:id`, ermittelt mit `routePath(c, -1)` aus `hono/route`), nicht die URL. Sonst gäbe es für jede ID eine eigene Zeitreihe. Unbekannte URLs erscheinen als `/*`. `GET /prometheus` ist wie beim Dozenten ohne Token, der Compose für Prometheus und Grafana liegt in `extras/compose/prometheus-grafana` der `hono.zip` und ist noch nicht im Repository
- `/auth/token` nimmt `POST` und `QUERY` (wie `/dev/db_populate`), der Body ist streng validiert (`username` und `password`). Der Server holt den Token per Password Grant bei Keycloak. GraphQL hat dazu die Mutation `token`. Eine Route für den Refresh Token gibt es noch nicht
- Das Client Secret kommt aus der `.env` (`CLIENT_SECRET`), nicht aus `config.toml`. Fehlt es, bricht der Start mit `CLIENT_SECRET in der Datei .env setzen` ab. Realm, Client und Port haben Standardwerte in `config.mts` (`javascript`, `javascript-client`, 8843), der Abschnitt `[keycloak]` in `config.toml` setzt nur den Host
- Bruno holt den Token selbst bei Keycloak (OAuth 2 in den Ordnern), nicht über den Appserver, wie beim Dozenten
- CI: `pnpm/action-setup` und `actions/setup-node` lesen pnpm und Node aus `devEngines` in der `package.json`, `pnpm install --frozen-lockfile`, nur lesender Zugriff (`permissions: contents: read`)

### Struktur im Vergleich zum Dozenten (Stand 29.11.)

| Dozent (`src/buch/...`) | Wir (`src/rezept/...`) |
|---|---|
| `src/index.mts` | `src/index.mts` (seit 29.11.) |
| `router/buch-router.mts`, `buch-write-router.mts` | `router/rezept-router.mts`, `rezept-write-router.mts` |
| `validation/*-validation.mts` | `validation/rezept-validation.mts`, `suchkriterien-validation.mts` |
| `service/buch-service.mts`, `buch-write-service.mts` | `service/rezept-service.mts`, `rezept-write-service.mts` |
| `mail/sendmail.mts` | `mail/sendmail.mts` |
| `graphql/` mit `schema`, `query-handler`, `mutation-handler`, `types` | `graphql/` mit `rezept-typedefs.mts`, `rezept-resolvers.mts`, `graphql.router.mts` (anders aufgebaut, nicht angeglichen) |
| Export `router` je Datei | Exporte `rezeptGetRouter`, `rezeptWriteRouter` (aussagekräftiger, bewusst nicht angeglichen) |
| `start` und `dev` starten `dist/src/index.mjs` (vorher `pnpm run tsc`) | `start` und `dev` starten `src/index.mts` direkt (Type Stripping) |

## Regeln des Dozenten

| Regel | Umsetzung |
|---|---|
| ECMAScript ab 2015 nutzen | Destructuring, Shorthand Properties, `async`/`await` |
| `const` zuerst, `let` nur wenn nötig, kein `var` | `var` ist function scoped |
| Immer `===` und `!==` | keine Typumwandlung, `eqeqeq` in `oxlint.config.mts` |
| Kein Default-Export, Import mit `{ }` | Ausnahme nur, wenn ein Tool es verlangt (zum Beispiel `drizzle.config.ts`, `oxlint.config.mts`) |
| Einfache Anführungszeichen, Semikolon | `singleQuote: true` in Oxfmt, `@stylistic/semi` in Oxlint |
| Zahlen immer als `number` | bei Drizzle `numeric({ mode: 'number' })`, sonst kommt ein String |
| Keine Enums, keine Constructor Properties | Type Stripping, stattdessen Union Types mit String-Literalen. `erasableSyntaxOnly` in tsc |
| Regeln werden in `oxlint.config.mts` definiert | |

## Hintergrund zu den Regeln (Frage, Antwort)

- **Warum kein Default-Export?** Beim Import sieht man nicht, was importiert wird, weil man den Namen frei ändern kann.
- **Warum Typdefinitionen (zum Beispiel `@types/node`), wenn Node in JavaScript geschrieben ist?** Sie beschreiben die Typen für Editor und `tsc` und helfen, Fehler zu vermeiden. Zur Laufzeit sind Typen **nicht** mehr vorhanden, Node schneidet sie beim Type Stripping weg.
- **Warum keine Enums und Constructor Properties?** Beide erzeugen echten JavaScript-Code und lassen sich beim Type Stripping nicht einfach wegschneiden.
- **Was ist `const`?** Die Variable kann nicht neu zugewiesen werden. Der Inhalt eines Objekts oder Arrays kann sich trotzdem ändern.
- **Drei Teile der `package.json`:** `dependencies`, `devDependencies` und `scripts` (Abkürzungen für Befehle, wie bei `pyproject.toml`).
- **Wozu `ETag` und `If-Match`?** Zwei Clients ändern nicht unbemerkt dasselbe Rezept. Der Client schickt die Version mit, die er gelesen hat. Ist sie veraltet, lehnt der Server mit 412 ab.

## Modell: Rezept

| Tabelle | Spalten | Entspricht beim Dozenten |
|---|---|---|
| `rezept` | `id`, `version`, `rezeptnummer` (eindeutig), `bewertung` (0 bis 5), `schwierigkeit` (EINFACH, MITTEL, SCHWER), `kosten`, `zubereitungszeit` (Minuten), `vegetarisch`, `datum`, `quelle`, `schlagwoerter` (jsonb), `erzeugt`, `aktualisiert` | `buch` |
| `titel` | `id`, `titel`, `untertitel`, `rezept_id` (1:1, eindeutig) | `titel` |
| `zutat` | `id`, `bezeichnung`, `menge`, `einheit`, `rezept_id` (1:n, mit Index) | `abbildung` |

`rabatt` und `buch_file` entfallen. `schwierigkeit` ist in der DB ein Postgres-Enum (`schwierigkeitsgrad`), im Code ein Union Type.

## Beobachtungen und Stolpersteine

- `numeric` kommt bei Drizzle als **String** zurück (`"11.10"`), für `number` ist `mode: 'number'` nötig
- Die Warnung zu `NODE_TLS_REJECT_UNAUTHORIZED=0` kommt aus der `.env` und ist nur für die lokale Entwicklung mit dem selbst signierten Zertifikat gedacht
- `src/config/postgresql/server.crt` und `extras/compose/postgres/init/tls/server.crt` sind identisch und gültig bis **07.02.2027**
- In der Zip passen die Postgres-Image-Tags nicht zusammen (`compose.yml`: `postgres:19rc1-trixie`, ReadMe: `dhi.io/postgres:19.0-debian13`). Enes startet Postgres deshalb aus dem FastAPI-Ordner mit `postgres:19beta4-trixie`
- `ER-Diagramm.plantuml` des Dozenten war veraltet und ist für Rezept neu geschrieben
- CI und pnpm: Am 29.11. schlug die CI mit `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH` (`settings.autoDedupe`) fehl. Die CI installiert pnpm über `^12.19.0` immer in der neuesten Version, und ab 12.23 stehen vier weitere Einstellungen im Lockfile-Kopf (`autoDedupe`, `dedupeInjectedDeps`, `dedupePeerDependents`, `linkWorkspacePackages`). Das Lockfile wurde mit pnpm 12.23 neu geschrieben, es läuft mit 12.19 bis 12.25
- Bruno: Im Runner muss die Environment `rezept` ausgewählt sein (eigenes Dropdown), sonst bekommen alle Requests mit Token 401 und die GraphQL-Folgerequests melden "Failed to parse GraphQL variables"
- Der Banner zeigt die Routen mit `inspectRoutes` aus `hono/dev`. Hono kennt die Namen der Handler nicht (`[handler]`), deshalb gibt es nur Methode und Pfad, nicht wie bei FastAPI auch die Funktion
- Das Script `pnpm run drizzle-kit-pull` gibt es nicht, der Befehl lautet `pnpm exec drizzle-kit pull`
- `pnpm self-update` nur **außerhalb** des Projektordners ausführen
- Docker Desktop muss laufen, sonst meldet `docker` einen Fehler zur Verbindung mit der Docker-API
- Oxlint, `sort-imports`: erst Imports mit mehreren Namen, dann mit einem Namen, innerhalb jeder Gruppe nach dem ersten Namen sortiert (Großbuchstaben vor Kleinbuchstaben)
- Oxlint, `TS2591` für `drizzle.config.ts`: die Datei steht deshalb im `include` der `tsconfig.json`. Das gilt später auch für `vitest.config.mts`
- Oxlint verbietet `process.env` (`node/no-process-env`), deshalb steht die Konfiguration als Konstanten in `src/config/*.mts`
- `arrow-body-style` verlangt bei Arrow-Functions, die ein Objekt zurückgeben, einen Block mit `return`, auch bei `map`
- `id-length` verbietet einstellige Namen (Ausnahmen nur `c`, `i`, `T`, `_`). Deshalb heißt der Parameter in `relations.mts` `rel` statt `r`
- Relationsnamen in `relations.mts` erscheinen im JSON der Schnittstelle, deshalb `titel`, `zutaten` und `rezept`
- `@tsconfig/strictest` hat `exactOptionalPropertyTypes`: Drizzle akzeptiert in `where` kein `undefined`. Nur vorhandene Suchkriterien kommen per Spread in den Filter
- Zod 4: `z.strictObject` lehnt unbekannte Parameter ab, `z.stringbool()` wandelt `"true"` und `"false"` aus der Query um, `z.flattenError` liefert die Fehler für die Antwort
- `c.req.json().catch(() => undefined)` verhindert einen Fehler 500 bei ungültigem JSON
- `beispiele-write.mts` verändert Daten (Rezept 30 und 70, neues Rezept 1000) und nicht zweimal ausführen, die Rezeptnummer `RZ-100` ist eindeutig
- Die `.env` ist nicht im Repository (jeder hat seine eigene, mit `CLIENT_SECRET` aus dem eigenen Keycloak und `NODE_TLS_REJECT_UNAUTHORIZED=0`). Das Bruno-Environment `rezept` mit dem Secret liegt ebenfalls nur lokal
- `nodemailer` 10.4.0 war am 8.11. erst einen Tag alt und wird von `minimumReleaseAge` abgelehnt, deshalb `nodemailer@10.3.1`. `nodemailer` 10 bringt eigene Typen mit, `@types/nodemailer` aus der `package.json` wird dadurch nicht gebraucht, stört aber nicht
- GraphiQL gibt es nur bei `NODE_ENV=development` (`graphiql: nodeEnv === 'development'` in `graphql.router.mts`, seit 30.11.). In `production` und `test` antwortet `GET` mit dem Header `Accept: text/html` mit 406 statt mit der Oberfläche, `POST` mit Abfragen funktioniert wie vorher
- Bei `rezepte` werden die Zutaten pro Rezept einzeln nachgeladen (eine kleine Abfrage je Rezept, höchstens 20). Das reicht hier, kann bei Bedarf in einer Abfrage gebündelt werden
- Die Hinweise "Agent skills awaiting approval: drizzle-kit" bei `pnpm add` können ignoriert werden
- Der Mailpit-Compose aus Aufgabe 1 liegt nicht im Repository `hono` (dort gibt es `debug`, `postgres` und `rezept`)
- Im Container prüft der Server Tokens gegen den Aussteller `https://keycloak:8443/realms/javascript` (aus `config.toml`). Tokens, die Bruno direkt bei `https://localhost:8843` holt, haben einen anderen Aussteller. Deshalb gibt es seit dem 30.11. in `[keycloak]` die Liste `weitereIssuer` (Standard leer): der eigene Aussteller aus `host`, `port` und `realm` ist immer erlaubt, die weiteren kommen dazu. `extras/compose/rezept/config.toml` setzt `https://localhost:8843/realms/javascript`, damit Bruno-Tokens auch gegen den Container gelten
- `hono/compress` macht den ETag komprimierter Antworten schwach (`W/"0"`). Ohne Anpassung lehnt `PUT` den Header `If-Match: W/"0"` mit 412 ab, in Bruno schlugen dadurch 4 Requests fehl
- Befehle wie `git` und `pnpm` immer im Projektordner `C:\workspace\javascript\drizzle` ausführen. Im Ordner `C:\` legt `pnpm add` sonst einen Ordner `node_modules` an (löschen)
- GitHub Actions meldete am 9.11. bei drei Läufen `Internal server error` (Fehler bei GitHub, nicht im Code). Auf der Seite des Laufs `Re-run all jobs`
- `key.pem` steht in der `.gitignore`: `git status` zeigt nur `certificate.crt`. Wer das Repository klont, muss `key.pem` selbst nach `src/config/tls` kopieren
- Die Oxlint-Regel `import/max-dependencies` (höchstens 10 Imports) ist in `src/app.mts` mit `// oxlint-disable-line` an einer Zeile abgeschaltet, wie beim Dozenten in der Datei `app.mts`
- Bruno-Environment: Eine Variable **ohne Haken** vor dem Namen ist ausgeschaltet. Im Auth-Tab des Ordners ist sie dann rot und Bruno schickt keinen Token mit. Am 11.11. waren so `clientId` und `username` unwirksam, und alle schreibenden Requests bekamen 401 nach 0 ms
- Das Keycloak-Log (`docker compose logs keycloak --tail 15` im Ordner `keycloak`) zeigt bei jeder Ablehnung einen `LOGIN_ERROR` mit Grund: `invalid_client_credentials` (falsches Client Secret, schon vor der Prüfung des Benutzers), `invalid_user_credentials` (falsches Passwort). So lässt sich ein falsches Secret im Bruno-Environment vom Server trennen, im Server-Log taucht der Abruf von Bruno nicht auf
- Der Admin-Benutzer hat im Token die Audience `realm-management` und `account` (wegen der Rollen `manage-users` und `realm-admin`). Der Server verlangt nur `account`, das reicht
- PowerShell 7 reicht `\"` innerhalb von `'...'` unverändert an `curl.exe` weiter, der Body ist dann kein JSON (Server: 400). Besser den Body in eine Datei schreiben und `--data-binary "@datei"` nutzen
- Bruno schreibt beim Anklicken eines Ordners manchmal einen leeren OAuth-2-Block in dessen `folder.bru` (am 11.11. in `GraphQL/folder.bru`). Vor jedem Commit mit `git status` prüfen und die Datei mit `git restore` verwerfen
- In Bruno müssen Header mit Bindestrich in Klammern stehen: `res.headers['content-type']`, nicht `res.headers.content-type`
- Die Node-Warnung zu `NODE_TLS_REJECT_UNAUTHORIZED` erscheint bei `pnpm run dev` (`node --env-file=.env`) beim ersten TLS-Zugriff, auch beim ersten Request an Keycloak
- Wird PostgreSQL beendet oder neu gestartet, meldet der Pool von `pg` das als `error`-Event der inaktiven Verbindungen (`terminating connection due to administrator command`). **Ohne Handler beendet Node.js dann den ganzen Appserver.** Das fiel am 11.11. beim Test der Readiness auf. Seitdem steht in `db.mts` `db.$client.on('error', logPoolError)`: Der Fehler wird geloggt, der Server läuft weiter, und die nächste Anfrage baut eine neue Verbindung auf
- Bruno kennt die Assertion `isTrue` nicht. Für Booleans `eq true` und `eq false` verwenden
- `expires_in` im Token ist nicht immer 1800: Keycloak rechnet die Restlaufzeit auf die Sekunde, und Bruno bekam am 11.11. einmal 1799. Assertions und Tests deshalb mit einem Bereich prüfen (`gte 1790` und `lte 1800`, bei `refresh_expires_in` entsprechend um 3600)
- `pnpm audit` meldet am 11.11. eine moderate Schwachstelle (`GHSA-g3hv-75wg-m249`, `minimatch` in `@stylistic/eslint-plugin > eslint`). Sie betrifft nur ein Entwicklungswerkzeug, ausnutzbar ist sie nur mit von außen bestimmten Glob-Mustern, und einen Fix gibt es erst mit `minimatch` 11 (`eslint` 10.14 nutzt noch Version 10). Wie beim Dozenten (`GHSA-ggr8-5vv4-36mx`) steht sie in `auditConfig.ignoreGhsas` in `pnpm-workspace.yaml`. Beim nächsten Update von `eslint` oder `@stylistic/eslint-plugin` prüfen, ob der Eintrag noch nötig ist
- CI und pnpm-Version: Die GitHub-Action `pnpm/action-setup` installiert die Version aus `devEngines.packageManager.version` der `package.json`. Am 12.11. stand dort noch `^12.18.0`, die CI nutzte deshalb pnpm 12.18.0 und brach bei `lockfile: format: v13` in `pnpm-workspace.yaml` mit `ERR_PNPM_INVALID_SETTING ... LockfileSetting` ab (die Einstellung kennt erst pnpm 12.19). Der Fehler zeigte sich im Schritt "Node.js installieren", der als Erster `pnpm` aufruft (`cache: pnpm`). Lokal fiel es nicht auf, weil dort pnpm 12.20 läuft. Bei jeder Einstellung in `pnpm-workspace.yaml`, die nur neuere pnpm-Versionen kennen, also die Mindestversion in der `package.json` mit anheben
- SonarQube (30.11.): `docker compose -f extras/compose/sonarqube/compose.yml up -d`, nach ca. einer Minute http://localhost:9000, erste Anmeldung `admin` / `admin` mit neuem Passwort. Das Token (My Account > Security) hat den Typ **Global Analysis Token**, weil der Scanner das Projekt `rezept` beim ersten Lauf selbst anlegt (ein Project Analysis Token braucht ein vorhandenes Projekt). Es steht nur in der `.env` als `SONAR_TOKEN`. Der erste Scan lädt JRE, Scanner-Engine und eine Node-Laufzeit und braucht deshalb länger, nicht mit Strg+C abbrechen. Reihenfolge: `pnpm run test:coverage`, dann `pnpm run sonar`
- SonarQube, Abdeckung: `pnpm run test:coverage` startet nur das Vitest-Projekt `unit` (mit `integration` bricht das Setup ohne laufenden Server ab, und die Abdeckung ist 0). Die Unit-Tests decken ihre sieben Dateien zu 100 % ab, SonarQube rechnet aber mit allen 522 Zeilen des Quellcodes und zeigt deshalb 4,4 %. Router, Services und Repository testen nur die Integrationstests, deren Server als eigener Prozess läuft und von Istanbul nicht gemessen wird. Das Quality Gate bewertet bei Community Build nur neuen Code und ist bestanden
- SonarQube, Healthcheck: Im Image `sonarqube:community` gibt es weder `wget` noch `curl`, der frühere Healthcheck meldete deshalb `unhealthy`, obwohl der Server lief (`docker inspect --format '{{json .State.Health.Log}}' sonarqube`). Jetzt prüft Bash über `/dev/tcp`, ob `/api/system/status` den Status `UP` liefert
- SonarQube, Fund `typescript:S9383`: Die Oxlint-Regel `no-void` verbietet `void`, und ein Event-Handler soll nicht `async` sein. Deshalb steht im SIGINT-Handler `disconnectDB().catch(...)` mit `oxlint-disable-next-line promise/prefer-await-to-then`
- Beim ersten Scan einer noch nicht committeten Datei meldet SonarQube `Missing blame information`. Die Warnung verschwindet nach dem Commit
- CORS (Code-Review am 30.11.): Die Optionen in `src/config/cors-options.mts` hießen `allowedHeaders` und `exposedHeaders`. Die Middleware `hono/cors` kennt aber nur `allowHeaders` und `exposeHeaders` und ignoriert unbekannte Namen. Dadurch fehlte der Header `Access-Control-Expose-Headers`, und ein Browser-Client (Angular, React) hätte `ETag` und `Location` nicht lesen können. TypeScript meldete nichts, weil das Objekt nicht typisiert war. Jetzt steht `satisfies Parameters<typeof cors>[0]` dahinter, ein falscher Name fällt beim `pnpm run tsc` auf. Außerdem `If-Not-Match` zu `If-None-Match` und `QUERY` bei `allowMethods`. Der Unit-Test `test/unit/cors-options.test.mts` schlug mit der alten Datei fehl
- Compose-Ordner (30.11.): `mailpit`, `keycloak`, `prometheus-grafana` und `backend` stammen aus der `hono.zip` und sind an `rezept` angepasst. `backend/compose.yml` startet Keycloak (das PostgreSQL einbindet) und Mailpit gemeinsam. Abweichungen von der Vorlage: Prometheus und Grafana speichern in den Named Volumes `prometheus_data` und `grafana_data` statt in `prometheus-data` und `grafana.db` (sonst legt Docker für eine fehlende Datei `grafana.db` ein Verzeichnis an), Prometheus bekommt nur das Zertifikat und nicht den privaten Schlüssel, der Job heißt `hono-rezept`. `extras/compose/keycloak/tls/key.pem` steht in der `.gitignore` und wird aus `src/config/tls/key.pem` kopiert. Keycloak nutzt das Image `dhi.io/keycloak:26.8.2-debian13` (Docker Hardened Image, braucht `docker login dhi.io`), Mailpit `axllent/mailpit:v1.33.1`. Die Compose-Ordner habe ich nicht in einem laufenden Docker getestet (nur die YAML-Syntax)

## Offen

### Aktuell (Enes)

- [x] Pull Request #4 und #5 gemergt
- [x] Bruno-Collection im Repository (`extras/bruno/javascript`), GraphQL-Ordner dazu
- [x] GraphQL mit Yoga, GitHub Actions und E-Mail an Mailpit (8.11., gemergt)
- [x] Mail an Herrn Zimmermann ist nicht mehr nötig: `hono.zip` beantwortet beide Fragen (Hono-Version und Zertifikat)
- [x] Aufräumen, Konfiguration mit `config.toml`, HTTPS, Pino-Logging und Middleware (9.11.)
- [x] Problem Details als Fehlerformat, zentraler Error-Handler und `/dev/db_populate` (11.11.)
- [x] Keycloak mit `jose`: Token-Route, Rollen für REST, GraphQL und `/dev/db_populate`, Bruno mit OAuth 2 (11.11., Bruno 55/55)
- [x] GraphQL `update` und `delete` mit Rollen (11.11., Bruno 62/62)
- [x] Health (liveness, readiness), Prometheus-Metriken und Fehler-Handler im DB-Pool (11.11., Bruno 65/65)
- [x] Node 26.13.1, pnpm 12.20.0, Lockfile v13 und `pnpm audit` (11.11.)
- [x] Banner beim Start (29.11.)
- [x] Dockerfile von Sai (Commit `07fe139` vom 17.11., direkt auf `main`): Image-Name `rezept` und Labels (29.11.). Der Image-Build mit `docker build --tag rezept:2026.10.1 .` läuft (29.11., 473 MB), der Start als Container über `extras/compose/rezept` (30.11.)
- [ ] Pull Requests von Sai prüfen und mergen, Code-Review und Abgabe
- [ ] Zeiterfassung (Enes, am Ende jeder Arbeitssession) und Projektplan (Sai und Enes) in Excel pflegen

### Sai (Vorschlag von Enes vom 11.11., noch mit Sai abzustimmen)

Der Code für REST, GraphQL, Keycloak, Health und Prometheus steht. Alles Übrige übernimmt Sai, jeweils als eigener Branch mit Pull Request (wie bei Enes, siehe "Stand der Arbeit"):

- [x] Vitest-Gerüst und Unit-Tests (30.11., `pnpm test`)
- [x] Vitest-Integrationstests (30.11., `pnpm run test:integration`, Token von `POST /auth/token`)
- [x] GitHub Actions: Vitest-Integrationstests im zweiten Job `integration` (30.11.: PostgreSQL und Keycloak als Container, Realm-Import `extras/ci/keycloak/realm-javascript.json`, Init-Skript `extras/ci/postgres/init-ci.sh`, Appserver per `node src/index.mts`), siehe `extras/ci/ReadMe.md`
- [x] Docker Compose: Compose-Ordner für Mailpit, Keycloak, Prometheus mit Grafana und `backend` (PostgreSQL, Keycloak und Mailpit zusammen) im Repository (30.11., Vorlagen aus `extras/compose` der `hono.zip`). Der Compose für die App und das Image sind seit 29./30.11. fertig
- [x] Lasttests mit Grafana k6 (30.11., `test/lasttest/script.ts`, Aufruf `pnpm run k6`, Installation `winget install k6 --source winget`)
- [x] SonarQube vorbereitet (30.11., `extras/compose/sonarqube/compose.yml`, `sonar-project.properties`, `pnpm run sonar` mit `SONAR_TOKEN` in `.env`)
- [x] SonarQube ausgeführt (30.11.): Quality Gate bestanden, 0 Security, 0 Maintainability, 0 Duplications, ein Fund in der Reliability (`typescript:S9383`, unbehandeltes Promise im SIGINT-Handler von `src/index.mts`) behoben, siehe Beobachtungen
- [x] `pnpm audit` am 30.11. wiederholt: unverändert nur die eine bewusst ignorierte Meldung (`GHSA-g3hv-75wg-m249`)
- [ ] OWASP Dependency Check (optional)
- [x] PlantUML-Diagramme und Dokumentation (30.11., `extras/doc/projekthandbuch`, `pnpm run asciidoctor`, API-Doku mit `pnpm run typedoc`)
- [x] `.env.example` ohne Secrets im Repository (Commit `554b709`)
- [ ] Regeln in `oxlint.config.mts` ergänzen: `no-var`, `prefer-const`, `@stylistic/quotes` (single), `prefer-destructuring`. Mit `pnpm exec oxlint --rules` prüfen, ob es eine Regel gegen Enums gibt
- [ ] Docker-Images für Node 26.13 und Bun 1.4.4 klären (Node und pnpm sind lokal aktualisiert)
- [ ] Zertifikat läuft am 07.02.2027 ab, vor der Abgabe prüfen
