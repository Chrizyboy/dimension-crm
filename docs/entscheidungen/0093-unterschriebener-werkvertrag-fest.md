# 0093 – Unterschriebener Werkvertrag steht fest, Portal-Korrekturen der Nachprüfung

Stand: 02.01.2027

## Anlass

Die unabhängige Nachprüfung vom 2.1.2027 (vier Prüfer, erfundene Daten) fand: Eine Person ohne Zeichnungsrecht
stellte über «Auftrag ändern» die Zahlungsbedingung eines vom Kunden unterschriebenen Werkvertrags von 50/30/20 auf
70/30. Das Kundenportal nannte der Kundin danach eine andere Anzahlung als ihr unterschriebenes Dokument.

Chris hat auf der Karte «Wähle, wer einen vom Kunden unterschriebenen Werkvertrag noch ändern darf.»
**«Nur du und Andreas»** gewählt (2.1.2027).

## Entschieden

- **Nur die Zeichnenden ändern.** In einem Mandat mit Zeichnenden (`einstellungen.werkvertrag.mandate.<m>.zeichner`,
  heute Halora) ändern Preis, Zahlungsbedingung, Inhalt, Sprache, Fassung und Unterschrift eines Vertrags im Stand
  «Unterschrieben» nur sie; auch zurück auf «Erstellt» nehmen ihn nur sie. Die Administration gehört nicht dazu.
  Ohne Zeichnende (Dimension Solaire) bleibt alles, wie es war.
- **Zwei Stellen in der Datenbank, keine in der App:** `auftrag_erstellen` lehnt ab, wenn Vertragswert oder
  Zahlungsbedingung vom unterschriebenen Vertrag abweichen (`werkvertrag.aendern_nur_zeichner`); gleiche Werte
  (z. B. nur ein anderer Standort) speichern weiterhin alle. Der Trigger `vertrag_unterschrieben` fängt dasselbe ab,
  wenn jemand direkt an der Tabelle ändert, `intern.vertrag_status_pruefen` den Wechsel des Stands.
- **Das unterschriebene Dokument bleibt.** Ändern die Zeichnenden nach der Unterschrift, ändern sich Auftrag und
  Zahlungsplan; der unterschriebene Vertrag wird nicht überschrieben. Im Verlauf steht «Auftrag nach der Unterschrift
  des Kunden geändert» mit der Person.
- **Nicht betroffen:** Notiz, abgelegtes PDF, Verknüpfung zum Projekt und alle Abläufe ohne angemeldete Person
  (Unterschrift im Kundenportal, Zeitplan, Sicherung).
- **Fenster «Auftrag ändern»:** Bei einem unterschriebenen Vertrag steht oben ein Hinweis, für die Zeichnenden ein
  anderer als für alle übrigen.

## Kundenportal: was die Nachprüfung sonst fand

- **Leistung der Anlage:** «10 kWp» wurde als «1 kWp» gezeigt (die Null fiel beim Kürzen weg). Behoben in der
  Anzeige, mit Test.
- **Auftrag ohne Verknüpfung zur Anfrage:** Entsteht ein Auftrag oder eine angenommene Offerte am selben Gebäude
  nach der Anfrage und ohne Verknüpfung, gilt die Anfrage als darin aufgegangen (`intern.portal_lead_ueberholt`):
  Das Vorhaben steht nur einmal im Portal, der alte Beratungstermin verschwindet. Eine Anfrage mit eigener Offerte
  oder ein Auftrag von früher sind davon nicht betroffen.
- **Terminwunsch:** Die Meldung kennt ihren Termin (`zum_termin`). Ist er vorbei, verschoben oder die Anfrage
  aufgegangen, gilt der Wunsch als erledigt und nie als überfällig. Liegt der Termin vor dem Tag, bis zu dem wir
  antworten, steht statt der Frist die Bitte um einen Anruf.
- **«Störung melden»** erst, wenn eine Anlage läuft oder am Projekt gebaut wird (Stand «im Bau» oder
  «abgeschlossen»).
- **Vor der Unterschrift** zeigt das Portal Gegenstand und Raten aus dem Vertrag selbst
  (`intern.portal_vertrag_raten` rechnet mit `zahlungsplan_vorschlag`), auch wenn es noch kein Projekt gibt.
- **Richtpreis:** Trägt eine Variante der Richtofferte `investitionRappen`, `vonRappen`, `bisRappen`, zeigt das
  Portal genau diese Zahlen wie im PDF (ganze Franken, mit Bandbreite); ohne sie wie bisher.
- **Zahlungsbalken** nach dem Anteil der Raten; verrechnet, aber noch nicht bezahlt, ist umrandet.
- **Am Handy:** Bestätigung bei «Weitere Person einladen» im Bild, derselbe offene Wunsch geht nicht zweimal hinaus,
  die Meldung zu einem abgelehnten Foto nennt die Datei.

## Bewusst nicht geändert

- Mängel, die jemand von Hand im Projekt einträgt, bleiben intern. Im Portal stehen nur Punkte aus der Abnahme,
  aus dem Portal und aus dem Service. Ob auch die anderen erscheinen sollen, entscheidet Chris.
- Der Link auf ein PDF gilt eine Minute. Wer die Adresse später neu lädt, sieht die Meldung des Speichers.
