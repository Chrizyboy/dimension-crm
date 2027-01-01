# 0080 Kundenportal: Projekt als Meilensteine aus dem Fahrplan, Zahlungen aus der Buchhaltung

Datum: 01.01.2027

## Ausgangslage

Chris hat am 29.12.2026 in der Auswahl zum Kundenportal bei «Wie offen zeigen wir die Baustelle?» «Nur Meilensteine»
gewählt (kein Baustellen-Tagebuch mit Fotos, das ist «später»). Am 31.12.2026: «nein alles gleich machen», Projekt,
Rechnungen, Service und Anlage sollen im Portal sein, bevor es für Kunden aufgeht.

## Entscheid

- **Der Fahrplan des CRM ist die Quelle.** Das Portal zeigt die Phasen der Ablauf-Vorlage als Meilensteine und
  darunter die Schritte. Der Stand kommt aus der Sicht `projekt_fahrplan`, also auch für automatische Schritte.
  Niemand pflegt fürs Portal etwas doppelt, und das Portal kann nie etwas anderes sagen als die Projekt-Akte.
- **Wortlaut für Kunden ist Daten.** `ablauf_schritte.portal_de`/`portal_fr`: Nur Schritte mit Wortlaut erscheinen.
  Interne Schritte (Installationsanzeige, IAT, Kontrollorgan, Beglaubigung) bleiben intern. Titel der Meilensteine in
  `einstellungen.portal.meilensteine`. Die Texte der Migration sind ein Vorschlag von Claude; Chris kann sie ändern
  lassen, ohne dass Code geändert wird.
- **Der Kunde sieht nur:** erledigt mit Datum, eingereicht mit Datum, offen. Keine Fristen (interne Planung, kein
  Versprechen), keine Notizen, keine Beträge. Schritte zu Zahlungen sieht nur, wer am Gebäude Preise sehen darf.
- **Zugesagt wird nur, was im CRM fixiert ist:** der Montagebeginn erst mit `bau_status = 'terminiert'`.
- Der Bereich «Projekt» erscheint, sobald der Auftrag bestätigt ist (Station 3), und bleibt nach der Übergabe als
  Rückblick stehen.

- **Zahlungen und Rechnungen** (Auswahl 29.12.2026, Paket 26: Ja): Der Kunde sieht je Projekt den Zahlungsplan mit
  dem Stand jeder Rate und seine übrigen Rechnungen, aus `zahlungsplan` und `rechnungen`. Nur Gestelltes, nie
  Entwürfe, Stornos, Mahnstufen. **Das Portal mahnt nicht** und nennt nichts «überfällig»: Eine Zahlung erscheint
  erst nach dem Abgleich im CRM, ein rotes «überfällig» träfe sonst Kunden, die schon bezahlt haben. Erinnern bleibt
  Sache des Mahnlaufs mit Freigabe.
- **Rechnungs-PDF nur, wenn es im CRM abgelegt ist.** Das Portal zeichnet keine eigene Rechnung: Die gültige
  QR-Rechnung kommt aus AbaNinja, eine zweite, leicht andere Fassung im Portal wäre ein Risiko. Offen für Chris: ob
  das PDF künftig bei jeder gestellten Rechnung von selbst abgelegt werden soll.

## Folgen

- Wer im Fahrplan einen Schritt auf erledigt setzt, informiert damit den Kunden. Das steht im Handbuch «Projekte».
- Für Klima und Dach gibt es noch keine Ablauf-Vorlage; solche Aufträge laufen heute über den Fahrplan
  «Photovoltaik». Eigene Vorlagen sind Daten (`ablauf_vorlagen`, `ablauf_schritte`) und brauchen die Schritte von Chris.
- Vorhaben sieht weiterhin nur der Zugang des Kontakts, dem Anfrage oder Projekt gehört (`portal_vorgaenge_fuer`).
