# 0090 – Abwicklung nach Prüfrunde 5

Stand: 01.01.2027. Befunde der unabhängigen Prüfung (Bericht in der Projektablage `kundenportal/pruefrunde-5/`).

## Entscheide

- **Keine Kundenmail mit offenem Platzhalter.** Eine Mail im Ausgangskorb lässt sich nicht freigeben, solange Betreff
  oder Text «{{…}}» enthält (Trigger `zz_platzhalter`, Fehler `ausgang.platzhalter`). Zahlungserinnerung und Mahnung
  bekommen Anrede, Absender und Firma wie «Per Mail».
- **Freigebende mit Rückfall.** Reihenfolge: Einstellung → feste Kürzel (Chris/Andy bzw. Erich/Chris) → Personen mit
  Zusatz «gl» (`intern.gl_personen`). So endet kein Ablauf ohne jemanden, der freigeben kann. Die App zeigt die Namen
  aus `freigabe_namen()` statt fester Texte.
- **Zur Freigabe geben.** Wer eine Halora-Rechnung vorbereitet, aber nicht freigibt, schickt sie mit
  `rechnung_freigabe_anfragen` (Glocke) an die Freigebenden. Storno einer gestellten Halora-Rechnung nur durch sie.
- **In Betrieb statt abgeschlossen.** Die IBN setzt den Bau auf «fertig», das Projekt bleibt «im Bau» und heisst in der
  Akte «In Betrieb». `intern.projekt_abschluss_pruefen` setzt «abgeschlossen», sobald keine Pflichtschritte, Mängel
  oder unbezahlten Raten mehr offen sind (Trigger auf Schritten, Mängeln, Zahlungsplan und Projekt). Bereits
  abgeschlossene Projekte bleiben, wie sie sind.
- **Fahrplan in Klartext.** Deutsche Namen ohne französische Kürzel; «Material bestellt / bereit», weil Halora kein
  eigenes Lager hat. «IAT» bleibt, bis geklärt ist, wie der Schritt heissen soll.
