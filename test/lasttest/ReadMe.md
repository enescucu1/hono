# Lasttests mit Grafana k6

Das Skript prüft die aktuellen Rezept-Endpunkte über REST und GraphQL und führt
zusätzlich einen REST-Ablauf zum Anlegen, Lesen und Löschen eines Testrezepts
aus. Es setzt die Datenbank nicht selbst zurück. Vor dem Test müssen daher der
Appserver, seine Backend-Dienste und Rezeptdaten verfügbar sein.

## Appserver starten

Die Compose-Anleitung und erforderlichen lokalen Dateien stehen in
`extras/compose/rezept/ReadMe.md`. Prüfe vor dem Start außerdem den Wert
`populate` in `extras/compose/rezept/config.toml`: Wenn er `true` ist, wird die
Datenbank beim Start des Servers neu geladen.

Für aussagekräftige Messergebnisse sollten im lokalen `config.toml` die
Debug- und Pretty-Logs reduziert werden:

```toml
[log]
level = "info"
pretty = false
```

## k6 ausführen

In PowerShell im Projektverzeichnis:

```powershell
cd test\lasttest
$env:K6_USERNAME = "admin"
$env:K6_PASSWORD = "<Passwort des lokalen Keycloak-Testbenutzers>"
k6 run script.ts
```

Das Skript verwendet standardmäßig `https://localhost:3000`. Eine andere URL
kann über `BASE_URL` angegeben werden. `K6_USERNAME` und `K6_PASSWORD` müssen
auf einen lokalen Keycloak-Benutzer mit Admin-Rolle verweisen; Zugangsdaten
gehören nicht ins Repository. Das Skript überspringt die TLS-Zertifikatsprüfung
und ist deshalb nur für lokale Testumgebungen gedacht.

Beim Setup holt k6 über `POST /auth/token` ein Access Token und lädt bis zu 20
vorhandene Rezepte für die Leseabfragen. Der Schreibtest nutzt das Token und
löscht das angelegte Rezept anschließend wieder. Der Mailversand des Servers
kann dabei Testnachrichten in Mailpit erzeugen.

k6 zeigt die Ergebnisse im Terminal an. Das Skript konfiguriert keinen
separaten Grafana-Dashboard- oder Prometheus-Export.
