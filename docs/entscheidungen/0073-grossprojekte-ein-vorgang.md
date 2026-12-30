# 0073 Grossprojekte: ein Vorgang mit nächstem Schritt (Schritt 1)

Datum: 29.12.2026

## Ausgangslage

Chris war mit dem Bereich Grossprojekte nicht zufrieden («zu wenig Automatismus»). Drei Versuche mit erfundenen Fällen
im Mandat Halora zeigten warum: Eine Website-Anfrage einer Firma, die schon als Grossprojekt geführt wird, ergab einen
zweiten Lead. Nach «bewilligt» geschah nichts von selbst. Ein Projekt ohne Bewegung blieb nach 15 Arbeitstagen
unbemerkt. Chris hat am 29.12.2026 per Karte entschieden: «Ja, Schritt 1 bauen».

## Entscheid

- **Schalter je Mandat.** Alles hier gilt nur für Mandate in `einstellungen.grossprojekte.pipeline.automatik.mandate`
  (Start: Halora, `intern.gp_automatik`). Im Mandat Dimension bleibt der Ablauf, wie er war.
- **Ein Vorgang.** Ein eigener Fund und sein Lead sind ein Vorgang, geführt im Grossprojekt. Für solche Leads startet
  keine Automation «Neuer Lead» und keine Erstkontakt-Glocke; im Verkauf stehen sie nicht unter «Jetzt anrufen», die
  Lead-Akte verweist auf das Grossprojekt.
- **Website-Anfrage derselben Firma.** `lead_aus_website` sucht ein offenes Grossprojekt (Adresse, Firmenname, Mail,
  Telefon; `intern.gp_fuer_anfrage`). Bewilligt mit Lead: kein zweiter Lead, Verlauf, Glocke, nächster Schritt
  «beantworten» heute. Noch in Prüfung: normaler Lead mit Uhr, am Grossprojekt verknüpft, Glocke «bitte entscheiden»;
  beim Bewilligen wird dieser Lead weiterverwendet.
- **Nächster Schritt mit Datum.** Beim Bewilligen und bei jedem Stufenwechsel setzt die Datenbank den Schritt aus
  `pipeline.schritte` (Text DE/FR, Tage; Wochenende wird Montag). Wer einen eigenen Schritt mitgibt, behält ihn. In
  der App ist der Schritt für Projekte in Arbeit Pflicht.
- **Partner-Frist.** Dossier an Youdera gesendet: `youdera.antwort_bis` und Schritt «nachfragen». Angebot erhalten:
  Schritt «mit dem Kunden besprechen».
- **Erinnern.** `grossprojekte_melden` (stündlich) läutet einmal je Datum bei überfälligem oder fehlendem Schritt und
  nennt bei der Wiedervorlage den Grund. «Mein Tag» zeigt «Heute fällig» vor «Zum Entscheiden».
- **Aufräumen.** Vertrag oder Verloren schliesst offene Aufgaben des Grossprojekts und leert den Schritt.
- **Einverständnis.** Ein Dossier an Youdera kommt nur mit `unterlagen.einverstaendnis` in den Ausgangskorb (Trigger
  `gp_dossier`), die App sperrt den Knopf vorher mit Begründung.
- **Eine Leistung.** Pipeline, Kopf und Rechner nennen dieselbe Zahl in derselben Reihenfolge (Vertrag, Rechner,
  Auslegung auf den Verbrauch, Dachschätzung) und sagen, woher sie kommt (`kwpMitQuelle`). Das gilt für beide
  Mandate: Die Summe der Pipeline nimmt jetzt die Auslegung auf den Verbrauch, wo es eine gibt.

## Nachtrag 29.12.2026: Einstiege «Kauf prüfen» und «Contracting prüfen»

Der Solarrechner für Betriebe auf halora.ch schickt `grossprojekt` und `anliegen` mit. Aus so einer Anfrage entsteht
zum Lead ein Grossprojekt «zu prüfen» (`intern.gp_aus_anfrage`): Titel ist der Firmenname, Dach und Verbrauch kommen
aus dem Rechner, der Lead hängt daran (mit Uhr, die Firma hat ja angefragt) und wird beim Bewilligen übernommen.
Gibt es zur Firma schon ein Grossprojekt, greift die Regel von oben. Bekannte Person mit abgeschlossenem Lead: Das
Grossprojekt entsteht ohne Lead, die Bewilligung legt einen neuen an. Migration `20261120041858_grossprojekt_aus_website`.

## Folgen

- Keine neue Stufe, kein neuer Bereich: Die sechs Stufen bleiben.
- Schritt 2 (Potenzialanalyse und Brief als Entwurf, Nachfassen, Unterlagen übers Portal, Unterstand beim Partner)
  und Schritt 3 folgen getrennt und brauchen je Chris' Ja.
- Migration `20261120030044_grossprojekte_schritt1` gehört ins nächste grosse Cloud-Update. Bis dahin verhält sich die
  App wie bisher (der Schalter fehlt, also ist die Automatik aus).
