# Rezept-Server mit Docker Compose

Im Verzeichnis `extras/compose/rezept` den Server samt PostgreSQL, Keycloak und
Mailpit bauen und starten:

```shell
docker compose up --build
```

Der Server ist unter `https://localhost:3000` erreichbar. Der Container erwartet
die lokale Datei `src/config/tls/key.pem`; sie wird nicht ins Repository
aufgenommen. Das zugehörige Zertifikat `certificate.crt` wird beim Image-Build
aus `src/config/tls` übernommen.

Die lokale Datei `.env` wird als Container-Umgebung geladen und muss unter
anderem `CLIENT_SECRET` für den Keycloak-Client enthalten. Sie enthält lokale
Konfiguration und darf nicht eingecheckt werden. Die nicht geheimen
Anwendungseinstellungen für Docker-Dienstnamen stehen in `config.toml`.

Die Compose-Dateien von Keycloak und Mailpit binden PostgreSQL beziehungsweise
Mailpit ein. Für Keycloak müssen in `extras/compose/keycloak/.env` die Werte
`KC_BOOTSTRAP_ADMIN_PASSWORD` und `KC_DB_PASSWORD` gesetzt sein. Die externen
Volumes und das PostgreSQL-Passwort-Secret müssen gemäß den ReadMes in
`extras/compose/keycloak` und `extras/compose/mailpit` vorhanden sein.

Zum Beenden:

```shell
docker compose down
```
