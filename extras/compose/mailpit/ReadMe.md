# Mailpit lokal betreiben

Mailpit nimmt E-Mails über SMTP entgegen und stellt sie in einer lokalen
Weboberfläche bereit. Die Nachrichten werden in einem Docker-Volume gespeichert.

## Volume erstellen und Mailpit starten

Das Compose-File verwendet das externe Volume `mailpit`. Es muss einmalig
angelegt werden:

```powershell
docker volume create mailpit
```

Mailpit starten:

```powershell
cd extras\compose\mailpit
docker compose up -d
docker compose ps
```

Die Weboberfläche ist unter <http://localhost:8025> erreichbar. Der SMTP-Port
ist `1025`. Die Anwendung auf dem Host verwendet `localhost` als Mailhost; ein
Container im Docker-Netzwerk `acme-network` verwendet den Hostnamen `mail`.

## Test-E-Mail senden

Zum Senden einer Testnachricht kann der Netshoot-Container im gemeinsamen
Docker-Netzwerk verwendet werden. In einer zweiten PowerShell:

```powershell
cd extras\compose\debug
docker compose up -d
docker compose exec netshoot bash
```

Im Bash-Prompt des Containers folgende SMTP-Nachricht senden:

```bash
{
  printf '%s\r\n' \
    'EHLO mailpit-test' \
    'MAIL FROM:<sender@example.test>' \
    'RCPT TO:<recipient@example.test>' \
    'DATA' \
    'From: Sender <sender@example.test>' \
    'To: Recipient <recipient@example.test>' \
    'Subject: Mailpit-Test' \
    '' \
    'Diese Nachricht wurde zum Test versendet.' \
    '.' \
    'QUIT'
} | telnet mail 1025
```

Die Nachricht sollte anschließend in der Weboberfläche erscheinen.

## Beenden

Die Bash-Shell mit `exit` verlassen und beide Compose-Projekte stoppen:

```powershell
cd extras\compose\debug
docker compose down
cd ..\mailpit
docker compose down
```

Das Volume bleibt dabei erhalten, sodass gespeicherte Nachrichten beim nächsten
Start noch vorhanden sind. `docker volume rm mailpit` entfernt das Volume und
löscht diese Daten dauerhaft.
