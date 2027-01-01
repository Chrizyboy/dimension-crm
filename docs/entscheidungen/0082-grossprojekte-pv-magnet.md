# 0082 Grossprojekte als Magnet für grosse PV-Aufträge

Datum: 01.01.2027

## Ausgangslage

Chris am 1.1.2027: «wir wollen auch an Grossprojekte kommen, das Tool dafür ist aktuell nicht gescheit und stört den
normalen Geschäftsablauf», «es soll wirklich ein Magnet sein für Grossaufträge und nicht unnütze Sachen, vor allem
PV», «die ganze Sache in Frage stellen». Beim Aufräumen der Daten hatte er am selben Tag 21 Firmen- und
Gemeinde-Leads aus diesem Werkzeug zum Löschen bestimmt (SBB, Gemeinden, Architekturbüros, Abwasserverband).

Was der Code bis dahin tat:

- **Punkte mischten Heizung und Dach.** Eine alte Ölheizung brachte 20 Punkte, so viel wie ein grosses Dach. Gemeinde
  (13) und Kanton (12) lagen fast gleich hoch wie eine Firma (15), obwohl sie über Ausschreibungen vergeben und nie auf
  einen Brief hin kaufen. Schon 300 m² Dach (gut 50 kWp) kamen in den Vorrat.
- **Jede Baumeldung** mit «Halle», «Schulhaus» oder «Heizungsersatz» wurde ein Grossprojekt, auch Gemeinde-Bauten.
- **«Bewilligen» legte sofort Lead und Kunde an.** Firmen und Gemeinden standen zwischen den echten Anfragen in den
  Leads, in der Kundenliste und in den Kennzahlen; die Zuteilung gab sie dem Verkauf nach PLZ.
- **Jeder starke Treffer läutete einzeln die Glocke,** und die Karte «Grossprojekte» stand zuoberst auf «Mein Tag»
  aller, die den Bereich sehen.
- **Was der Zeitplan fand, landete im Mandat Dimension Solaire,** weil ohne angemeldete Person dieses Mandat gilt,
  auch für Dächer um Muri, die seit dem 18.12.2026 zu Halora gehören.

## Entscheid

1. **Nur PV zählt, nur Grosses.** Punkte 0–100 aus Grösse in kWp (bis 35, ab `magnet.min_kwp` = 75 kWp 40 %, volle
   Punkte ab 750 kWp), Eigenverbrauch der Nutzung (bis 25: Kühlhaus und Industrie vorne), wer entscheidet (bis 20:
   Firma auf eigenem Dach vorne), Anlass «warum jetzt» (bis 10: Neubau/Umbau gemeldet, Heizungsersatz, fossile
   Heizung) und Nähe (bis 10); dazu wie bisher die Youdera-Ampel. Die Grösse zählt das ganze geeignete Dach (eine
   Firma kann kaufen und einspeisen); die Youdera-Anlage auf den Verbrauch zeigt die Akte separat. Von Hand Erfasstes,
   Website-Anfragen und Übernommenes fallen nur als Einfamilienhaus oder geschützter Bau heraus, sonst bekommen sie nur die Punkte. Unter 75 kWp (Chris 1.1.2027, vorher 150), mit Verbrauch unter `magnet.min_verbrauch_kwh` = 100'000 kWh/Jahr (Ausschluss `wenig_verbrauch`: viel Verbrauch ist Pflicht, Quelle Rechnung oder Schätzung steht am Fund), Gemeinde und Kanton (`magnet.oeffentlich`,
   laufen über «Ausschreibungen») und reine Heizungen ohne Dach sind ausgeschlossen. Die Schätzung (kWp, Ertrag,
   Investition) bleibt die alte Rechnung (`intern.gp_bewerten_alt`). Ohne `magnet.aktiv` gilt die alte Bewertung.
2. **Quellen schärfer.** Dachsuche ab 450 m² geeignetem Dach, nur Gebäudeklassen von Firmen (Industrie, Lager, Handel,
   Landwirtschaft, Büro, Spital, Heim; keine Schulen und Sporthallen). Baumeldungen nur mit grossem Gebäude, nicht
   öffentlich und nicht als reine Heizungs-Meldung. Der Vorrat wird beim Einspielen neu bewertet.
3. **Getrennt vom Tagesgeschäft.** «Übernehmen» (früher «Bewilligen») legt keinen Lead an, in keinem Mandat. Kunde
   und Lead entstehen nur mit dem Knopf **An Verkauf übergeben** (`grossprojekt_an_verkauf`, darf wer übernehmen darf
   oder verantwortlich ist), im Mandat des Grossprojekts, mit Ansprechperson, an die verantwortliche Person. Eine
   Website-Anfrage derselben Firma ist eine echte Anfrage: Hat das Grossprojekt noch keinen Lead, entsteht ihrer und
   hängt am Grossprojekt (in Arbeit: an die verantwortliche Person, nächster Schritt heute, Glocke). Ausgeschlossene
   Grossprojekte nehmen keine Anfrage auf. Zurücknehmen (Nein, wieder prüfen) eines übernommenen Grossprojekts ohne
   Lead darf nur, wer übernehmen darf oder verantwortlich ist; Stufe, Schritt und Aufgaben werden dabei geleert.
   **Ein Geschäft, eine Person:** Grossprojekt und verknüpfter Lead haben immer dieselbe Person (Trigger
   `zz_gp_eine_person`, `gp_lead_folgen`). Beim Verknüpfen gewinnt das Grossprojekt nur, wenn es übernommen ist und
   der Lead «neu»; sonst (Anfrage zu einem noch nicht angeschauten Fund, Lead schon in Arbeit) gewinnt die Person am
   Lead. Gewonnene und verlorene Leads behalten ihre Person (Kennzahlen). Die Person ändert nur
   `grossprojekt_verantwortlich_setzen` (Trigger `schuetzen_verantwortlich`): ohne Recht zum Bewilligen nur ein freies
   Grossprojekt für sich selbst oder das eigene weitergeben. Ein Lead im Papierkorb hängt nicht mehr am Grossprojekt,
   wiederhergestellt hängt er wieder daran. Baumeldungen zählen nur mit einem Stichwort für Betriebsbauten
   (`magnet.stichworte_gross`, am Wortanfang: «stall» trifft nicht «Installation»), und nur Funde der Dachsuche zählen
   gegen `pro_woche`. Der Vorrat kennt kein Mandat: `pro_woche` gilt für beide zusammen (offen für Chris).
   Nein und Später entscheidet wie Übernehmen nur Andy, seine Vertretung oder die verantwortliche Person. Eine
   Website-Anfrage zu einem noch nicht übernommenen Fund läutet nur bei diesen, nicht bei der Person im Verkauf.
   «An Verkauf übergeben» verknüpft einen offenen Lead der Firma nur für dasselbe Gebäude (PLZ und Strasse).
4. **Ruhe.** Glocke gebündelt je Person und Lauf: eine für neue Treffer («3 neue Grossprojekte»), eine für fällige
   Schritte («2 Grossprojekte brauchen dich»). Glocke für neue Treffer ab `melden_ab` = 55 Punkten. «Mein Tag» zeigt
   die Karte zuunterst und nur, wenn die Person verantwortlich ist und etwas fällig ist oder (nur wer übernehmen darf)
   Treffer warten.
5. **Mandat nach Standort.** Ohne angemeldete Person bekommt ein neues Grossprojekt das Mandat aus
   `mandat_je_standort` (Muri → Halora, Bulle → Dimension).
6. **Oberfläche.** Reiter «Diese Woche» (öffnet zuerst), «In Arbeit», «Später», «Alle», «Annahmen». Die Karte zeigt
   oben den möglichen Auftrag in CHF und kWp, die stärksten Gründe in Worten (`lib/magnet.ts`), wer entscheidet und
   wen man anruft, Fehlendes rot.

Bestehende Grossprojekte und Leads ändert die Migration nicht (nur die Punkte der offenen werden neu gerechnet, weil
sich die Einstellung ändert). Welche alten Leads weg sollen, entscheidet das Aufräumen (Thread «CRM zum Schluss
aufräumen»).

## Folgen

- Werte in `einstellungen.grossprojekte.magnet`, `mandat_je_standort`, `suche` (nur Administration).
- Neue Kennzahl-Quelle: Leads mit Quelle «grossprojekt» gibt es erst nach «An Verkauf übergeben».
- Tests: `supabase/tests/grossprojekte.test.sql`, `grossprojekte_schritt1.test.sql`, `src/modules/contracting/lib/magnet.test.ts`.
