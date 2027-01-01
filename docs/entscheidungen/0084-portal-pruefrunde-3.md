# 0084 – Kundenportal: Befunde der dritten unabhängigen Prüfung

Stand: 01.01.2027

## Anlass

Dritte Runde mit vier frischen Prüfern, diesmal auf dem gemeinsamen Stand aller offenen Änderungen (Kundenportal,
Aufräumen, Abwicklung, Zeiterfassung, Grossprojekte, Verkauf). Urteil: weiter «nicht freigeben». Sicherheit von
aussen 10 von 10, Anmeldung 9, Gestaltung 8. Die Fehler lagen im wichtigsten Ablauf: unterschreiben und zahlen.

## Entschieden

- **Eine Rechnung steht im Portal erst, wenn sie versendet ist.** `intern.portal_rechnungen_sichtbar` zeigt
  «gestellt» nur mit `intern.rechnung_versendet` (an AbaNinja übergeben oder aus dem Ausgangskorb gesendet);
  teilbezahlt und bezahlt immer. Bis dahin bleibt die Rate «wird später verrechnet». Vorher behauptete das Portal
  «haben Sie per E-Mail oder Post erhalten» für eine Rechnung, die nie hinausging.
- **Vor der Unterschrift steht da, was unterschrieben wird.** Werklohn, Auswahl und Raten kommen aus der Auswahl in
  der Offerte und aus dem Zahlungsplan des Vertrags. Gehört der Vertrag nicht eindeutig zu einem Vorhaben am Gebäude,
  zeigt die Seite nichts statt des Falschen. Massgebend bleibt das PDF.
- **Wohin der Code geht, steht vor dem Anfordern da** (`intern.portal_code_stand`: Weg, gekürzte Nummer). Fehlt die
  Handynummer, sagt es die Seite, bevor jemand unterschreibt.
- **Ein angeforderter Code übersteht Neuladen und Gerätewechsel.** Die Sicht nennt `code.offen_bis` und die
  Unterschrift, für die der Code gilt (nur der Person selbst, nur solange er gilt). Der Zustand liegt in der
  Datenbank, nicht im Browser.
- **Meldungen stehen beim Knopf, der sie ausgelöst hat,** und kommen ins Bild. Ein eingefügter Code mit Leerzeichen
  kommt ganz an.
- **Nach der Unterschrift nennt das Portal die erste Rate** mit Betrag und Bezeichnung aus dem Zahlungsplan, solange
  nichts verrechnet ist, mit dem Satz «Die Rechnung dazu erhalten Sie von uns.» Mehr verspricht es nicht.

## Bewusst nicht geändert

- **«40 % bei Vertragsunterzeichnung (Administration)»** ist der Wortlaut der Vertragsvorlage (Chris, 31.10.2026).
  Ein Prüfer las es als internen Vermerk. Ob Halora den Zusatz behält, entscheidet Chris.
- **Mitteilungen per E-Mail** (Offerte bereit, Vertrag bereit, Termin, Antwort im Portal): von selbst dürfen nur
  Anmelde-Codes und Empfangsbelege hinaus (Auswahl vom 29.12.2026). Alles Weitere braucht Chris' Ja.
- **Hochgeladenes ansehen oder zurückziehen, Rechnungs-PDF bei jeder Rechnung, Richtofferte im Portal bestellen:**
  neue Funktionen, Frage an Chris.
