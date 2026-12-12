# Hier Wirken – Landingpage Balkonkraftwerk-Bonus (Mockup)

Statischer Entwurf einer Kampagnen-Landingpage für einen Klimabonus auf Balkonkraftwerke im Chiemgau. Besucher rechnen im Amortisationsrechner aus, wann sich ein Set lohnt (ohne und mit Bonus), und klicken weiter zum lokalen Händler oder zum Bonus-Antrag.

Die Seite ist reines HTML, CSS und JavaScript ohne Build-Schritt:

```
index.html          Inhalt der Seite
assets/css/style.css Styles (Designsystem-Tokens und Komponenten)
assets/js/main.js    Rechner, Set-Auswahl und Region-Variablen
assets/img/          Logo und Fotos (lokal, kein Hotlinking)
```

## Lokal starten

Im Projektordner einen einfachen Webserver starten und im Browser öffnen:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 aufrufen
```

Alternativ lässt sich `index.html` auch direkt per Doppelklick öffnen.

## Wichtige Hinweise

- **Beispielinhalte:** Preise, Lieferzeiten, Set-Bezeichnungen, Händlertexte sowie Strompreis- und Ertragswerte im Rechner sind Platzhalter bzw. Beispielinhalte und nicht mit dem Händler abgestimmt.
- **Logos:** Das Hier-Wirken- bzw. Klimabonus-Logo und das Logo von GR Solartechnik unter `assets/img/` gehören den jeweiligen Unternehmen. Vor jeder Veröffentlichung über das Mockup hinaus ist eine Freigabe von Hier Wirken (und für das Händlerlogo von GR Solartechnik) nötig.
- **Fotos:** Die Fotos stammen von Wikimedia Commons (CC BY / CC BY-SA). Die Bildnachweise stehen im Footer der Seite und müssen erhalten bleiben.
