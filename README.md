# Bike Leasing Radar - Windows 11 Edition (Lokal)

_Dieses Projekt wurde von Manus AI für den direkten Einsatz auf Windows 11 ohne Docker optimiert._

## Inhaltsverzeichnis

- [Über diese Version](#über-diese-version)
- [Voraussetzungen](#voraussetzungen)
- [Installationsanleitung (3 einfache Schritte)](#installationsanleitung-3-einfache-schritte)
- [Server starten](#server-starten)
- [Netzwerkzugriff für Mitarbeiter](#netzwerkzugriff-für-mitarbeiter)
- [Admin-Bereich und Benutzerverwaltung](#admin-bereich-und-benutzerverwaltung)

---

## Über diese Version

Diese Version ist speziell für den **Einsatz auf einem Windows 11-PC oder -Server in Ihrem lokalen Netzwerk** konzipiert. Sie ist einfach zu installieren und zu verwalten, ohne dass Docker-Kenntnisse erforderlich sind.

- **Datenbank**: Nutzt PostgreSQL für robusten Mehrbenutzerbetrieb.
- **Login**: Verwendet ein einfaches, ID-basiertes Login-System.
- **Setup**: Einfache Installation durch geführte Skripte.

## Voraussetzungen

1.  **Python**: Version 3.11 oder höher (Download: [python.org](https://www.python.org/downloads/))
2.  **Node.js**: Version 18 oder höher (Download: [nodejs.org](https://nodejs.org/))
3.  **PostgreSQL**: Version 14 oder höher (siehe `POSTGRESQL_SETUP.txt`)

---

## Installationsanleitung (3 einfache Schritte)

### Schritt 1: PostgreSQL einrichten

-   Folgen Sie der Anleitung in der Datei **`POSTGRESQL_SETUP.txt`**, um PostgreSQL zu installieren und die Datenbank zu erstellen.

### Schritt 2: Konfiguration anpassen

1.  Öffnen Sie die Datei **`.env`**.
2.  Tragen Sie Ihr PostgreSQL-Passwort in der Zeile `DATABASE_URL` ein:
    ```
    DATABASE_URL=postgresql://postgres:IhrPasswort@localhost:5432/bike_leasing_db
                                       ^^^^^^^^^^^
    ```

### Schritt 3: Anwendung installieren

-   Führen Sie die Datei **`INSTALL.bat`** per Doppelklick aus.
-   Dieses Skript installiert automatisch alle notwendigen Komponenten für das Backend und Frontend.

---

## Server starten

-   Führen Sie die Datei **`START.bat`** per Doppelklick aus.
-   Ein Konsolenfenster öffnet sich und zeigt den Server-Status an.
-   Die Anwendung ist nun auf Ihrem PC unter **[http://localhost:8000](http://localhost:8000)** erreichbar.

**Wichtig**: Das Konsolenfenster muss geöffnet bleiben, solange der Server laufen soll.

## Netzwerkzugriff für Mitarbeiter

Damit Ihre Mitarbeiter im selben Netzwerk auf die Anwendung zugreifen können, müssen Sie zwei Dinge tun:

1.  **Firewall-Regel erstellen**: Folgen Sie der Anleitung in `POSTGRESQL_SETUP.txt` (Schritt 4), um den Port 8000 freizugeben.

2.  **IP-Adresse mitteilen**: Finden Sie Ihre lokale IP-Adresse heraus (siehe `POSTGRESQL_SETUP.txt`, Schritt 5) und teilen Sie diese Ihren Mitarbeitern mit.

    Beispiel-Zugriff für Mitarbeiter: `http://192.168.1.100:8000`

## Admin-Bereich und Benutzerverwaltung

-   **Initialer Admin**: Beim ersten Start wird ein Admin-Benutzer mit der ID `admin` erstellt.
-   **Login**: Loggen Sie sich mit der ID `admin` ein (das Passwortfeld kann leer bleiben).
-   **Benutzer anlegen**: Im Admin-Bereich können Sie nun die Mitarbeiter-IDs für Ihr Team anlegen. Diese können sich dann ebenfalls ohne Passwort einloggen.
