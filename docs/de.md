# GM (myChevrolet / OnStar)

Chevrolet Bolt, Equinox EV und weitere GM-Fahrzeuge: Akku, Reichweite, Laden, Türen und Fernstart über die GM-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und danach den Store für externe Integrationen.
2. Suchen Sie **GM (myChevrolet / OnStar)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **Zugriffstoken**: das Bearer-Token Ihres GM-Kontos (myChevrolet / OnStar). Die Integration meldet sich nicht selbst bei GM an, und das Token läuft ab: fügen Sie ein neues ein, wenn der Status eine abgelehnte Verbindung meldet.
- **OnStar-PIN**: nötig zum Ver- und Entriegeln sowie für den Fernstart. Für reinen Lesezugriff leer lassen.
- **Aktualisierungsintervall**: wie oft jedes Fahrzeug gelesen wird (mindestens 60 s, standardmäßig 300 s).

Klicken Sie auf **Verbindung testen**: die Fahrzeuge Ihres Kontos werden aufgelistet. Fügen Sie sie dann im Tab **Erkennung** hinzu. Die Integration arbeitet nur über die Cloud und funktioniert überall, wo GM OnStar verfügbar ist.

## Verwendung

Jedes Fahrzeug ist ein Gerät: Akkustand, elektrische Reichweite, Laden, angesteckt, Kilometerstand, die vier Reifendrücke sowie zwei Schalter: **Türen verriegelt** und **Fernstart (Klima)**.

## Szenen und Dashboards

- **Auslöser**: _Laden gestartet oder beendet_ (Filter nach Fahrzeug und Änderung) und _Akku niedrig_ (einmal ausgelöst, wenn der Akku auf 20 % oder weniger fällt).
- **Aktionen**: Fahrzeug aktualisieren, Türen verriegeln, Türen entriegeln, Fernstart, Fernstart abbrechen, Lichter blinken lassen. Jede liefert `success`; _Aktualisieren_ liefert zusätzlich `battery_level`.
- **Widget** _Fahrzeugstatus_: Akku, Reichweite und Kilometerstand, Lade-, Stecker- und Verriegelungsstatus, mit den Tasten Aktualisieren / Verriegeln / Entriegeln. Das Fahrzeug wählen Sie in den Widget-Einstellungen (standardmäßig das erste).

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-gm-mychevrolet-onstar/issues).
