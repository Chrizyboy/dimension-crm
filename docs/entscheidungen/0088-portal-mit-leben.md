# 0088 – Kundenportal mit Leben: Bilder, Live-Ansicht, Foto der Ansprechperson

Stand: 01.01.2027

## Anlass

Chris am 1.1.2027 zum gebauten Portal: «wirkt so leer wie spital kein leben», «auch das bild vom berater», «es soll
nicht so steril sein … ein wenig animation und bewegung und illustration» und «was ist zum beispiel mit dem wo ist wie
im herstellerportal». Gewählt hat er echte Herstellerbilder, für die Live-Werte ein eigenes Halora-Konto bei den
Herstellern. Das Portal bleibt für Kunden ausgeschaltet.

## Entschieden

- **Bilder** zu Offerte, Varianten, Anlage, Projekt und «Weitere Leistungen». Welches Bild zu welchem Bauteil gehört,
  entscheidet `portal/oeffentlich/bilder.js` aus Art, Hersteller und Modell. Das Gerät eines Herstellers steht nur
  da, wenn der Hersteller genannt ist; sonst ein allgemeines Bild des Themas. Unter Herstellerbildern steht die
  Quelle («Bilder: Huawei.»).
- **Vergleichbare Bilder** (Chris 01.01.2027: «die Bilder müssten unterschiedlich sein und vergleichbar»): Die
  Varianten zeigen dasselbe Haus im selben Ausschnitt, je nach Variante ausgestattet (halbes oder ganzes Dach,
  Speicher im Carport, Auto an der Ladestation; acht Bilder unter `bild/haus/`). Jede Option hat ein eigenes Bild,
  auch Notstrom, Lastmanagement, Optimierer und Energiemanager; mehrere Speicher einer Liste zeigen denselben
  Speicher in ein bis drei Modulen. In einer Liste steht kein Bild zweimal (`bildWahl.js`: `variantenBilder`,
  `optionenBilder`). «Ohne Speicher» zählt nicht als Speicher (`bereinigt`). Beim Zusammenstellen folgt das grosse
  Hausbild der Auswahl (`hausSzene`). Die Serie ist selbst erzeugt und als «Beispielbilder» bezeichnet.
  Wärmepumpe, Klima und Dach haben seit dem Abend des 01.01.2027 ebenfalls eine Serie (`bildGewerke.js`, `feinZu`):
  Je Gewerk gibt es «Typen», die das Bild verfeinern (aussen/innen aufgestellt, Erdsonde; Wandgerät, Multi-Split,
  Truhe, Deckenkassette; Ziegel, Flachdach), und «Zubehör» mit eigenem Bild (Warmwasser, Puffer, Rückbau, Regelung;
  Dachfenster, Dämmung, Spengler, Gerüst). Zubehör gewinnt nur, wenn es die Hauptsache des Namens ist: «Dachfenster»
  zeigt das Dachfenster, «Neue Ziegel mit Dachfenstern» bei gleichnamigen Varianten erst das neue Dach. Sagen
  mehrere Varianten dasselbe, kommen neutrale Bilder des Gewerks, keines behauptet eine Bauart. Alle Themenbilder
  unter `bild/thema/` sind selbst erzeugt; die sieben älteren allgemeinen Bilder unklarer Herkunft sind ersetzt.
  Fotos von Herstellern liegen nur unter `bild/produkt/` (mit Chris' Ja vom 01.01.2027).
- **Aus der unabhängigen Prüfung vom 01.01.2027:** Der Werklohn steht am Werkvertrag selbst in der Sicht
  (`werklohn_rappen`), damit er vor der Unterschrift da ist, auch ohne Projekt. `intern.portal_zustaendig` nimmt bei
  der Anfrage zuerst die zugeteilte Person (`tour_person_id`). Läge die zugesagte Antwort auf einen
  Verschiebewunsch am Tag des Termins oder danach, nennt die Seite kein Datum und bittet um einen Anruf. Ein Termin
  zählt im Portal, wenn er in der Zukunft liegt und die Anfrage bei «Termin vereinbart» oder «Zur Offerte» steht
  (`intern.portal_termin_lead`): So bleibt ein Termin sichtbar, der abgemacht wird, während die Offerte schon in
  Arbeit ist. Andere Stände zeigen keinen Termin, damit ein alter Zeitpunkt nie als Termin erscheint.
- **Freigabe des Werkvertrags gilt für eine Fassung:** Ändert jemand den freigegebenen Vertrag (`version` steigt),
  leert der Trigger `vertrag_freigabe_fassung` den Stand und meldet es den Zeichnenden. Eine Rückgabe mit Grund
  sehen auch die Zeichnenden selbst. Offen für Chris: Anfrage als Aufgabe statt nur Glocke, «Stornieren» nur für
  Zeichnende.
- **Live-Ansicht «Jetzt gerade»** bei der Anlage: Leistung von Dach, Haus, Speicher und Netz als Energiefluss und in
  Zahlen, dazu der Ertrag von heute. Die Werte liegen je Anlage in `intern.anlagen_live`; nur der Server schreibt sie
  (`anlage_live_setzen`, service_role). **Ohne Werte gibt es keine Karte, nie erfundene Zahlen.** Nach 45 Minuten
  ohne neuen Wert steht die Karte still und sagt, von wann die Zahlen sind; nach 24 Stunden verschwindet sie.
- **Foto der Ansprechperson:** `personen.portrait`, klein und quadratisch als Daten-Adresse. Hinterlegen kann es
  **nur die Person selbst** (Mein Konto › **Mein Foto**, `portrait_setzen`, Trigger `portrait_nur_selbst`); entfernen
  darf es auch die Administration. Ohne Foto zeigt das Portal den Anfangsbuchstaben. Dieselbe Spalte nutzen die
  Kundenmails (Rahmen des Bereichs Offerten).
- **Bewegung:** Karten und Listen blenden gestaffelt ein, der Energiefluss läuft. Wer am Gerät «weniger Bewegung»
  eingestellt hat, sieht alles ruhig.
- **Zugang ohne Einladungs-Mail:** `portal_zugang_anlegen` legt Zugang und Rolle an wie die Einladung, ohne Mail.
  Für Mails, die den Link zum Portal selbst tragen (Offert-Mail). `portal_einladen` ruft es auf, damit beide
  dieselben Prüfungen haben.
- **Am Handy** bleibt, was den Fokus hat, über der festen Leiste (`scroll-padding-bottom`).
- **Netzbetreiber neutral** (Chris 01.01.2027): «Ihre Anlage ist beim Netzbetreiber angemeldet.» und «Beim
  Netzbetreiber ist nachgefragt.» statt «Wir haben …». Der Satz stimmt, egal wer anmeldet. Die Migration ändert nur
  den ursprünglichen Wortlaut in `einstellungen.portal.ereignisse`.

## Bewusst offen

- **Anbindung der Hersteller** (Huawei, Sigenergy, Fronius): Die Werte holt später ein Server-Ablauf je Hersteller,
  Zugangsdaten nur als Supabase-Secrets. Stand 1.1.2027: Huawei-Zugang im Konto der Halora Energie AG angelegt, noch
  ohne Anlagen; Sigenergy noch offen (Installateur-Konto); Fronius-Registrierung wegen Wartung bis
  etwa 3.1.2027 gesperrt. Welche Anlage zu welcher Anlage beim Hersteller gehört, steht in `anlagen.monitoring`
  (`hersteller`, `kennung`).
- **Tagesverlauf** (Kurve) und Stand je Gerät zeigt das Portal noch nicht.
