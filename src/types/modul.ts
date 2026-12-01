import type { Recht } from './anmeldung'

/** Sprachen der Oberfläche. Kundendokumente folgen der Sprache des Kunden. */
export type Sprache = 'de' | 'fr'

/** Text in beiden Sprachen. */
export type Zweisprachig = Record<Sprache, string>

/** Navigations-Gruppen der Seitenleiste, nach Arbeitsschritt (Entscheid 0058). */
export type NavGruppe =
  'uebersicht' | 'kontakte' | 'verkauf' | 'akquise' | 'abwicklung' | 'finanzen' | 'betrieb' | 'hilfe'

/** Kenndaten, die jedes Fachmodul in seiner index.ts exportiert. */
export interface ModulMeta {
  /** Eindeutige, kurze Kennung (= Ordnername), z.B. "sales". */
  id: string
  titel: Zweisprachig
  /** Kurzer Name für die Leiste unten am Handy, wenn der Titel dort nicht ganz Platz hat (z. B. «Baustelle»). */
  kurztitel?: Zweisprachig
  /** Ein Satz, was man in diesem Bereich erledigt; macht Namen eindeutig (z.B. «Anfragen & Leads» vs. «Offerten»). */
  untertitel: Zweisprachig
  /** Pfad der Hauptansicht, z.B. "/sales". */
  pfad: string
  /** Name eines lucide-Icons in kebab-case, z.B. "sun". */
  icon: string
  gruppe: NavGruppe
  /** Phase des Bauplans, in der das Modul gebaut wird (0 = gemeinsamer Baustein). */
  phase: Phasennummer
  /**
   * Recht, ohne das der Bereich verborgen bleibt (z. B. «finanzen»); bei mehreren genügt eines. Bereiche mit «admin»
   * sind System-Bereiche und erscheinen für alle mit dem Recht. Die Daten schützt zusätzlich RLS.
   */
  recht?: Recht | readonly Recht[]
  /** Immer sichtbar, unabhängig von der Bereichs-Auswahl (wie «Mein Tag» in der Vorlage). */
  immer?: boolean
  /** Namen aus V234 (z. B. «Bauplanung»), damit die Suche (Ctrl K) den Bereich auch unter dem alten Namen findet. */
  auchGenannt?: readonly string[]
  /**
   * Gehört in der Seitenleiste zu einem anderen Bereich (id), z. B. Wartungsverträge zu den Werkverträgen («Verträge»
   * wie in V234). Beide Seiten zeigen oben den Umschalter, die Seitenleiste nur einen Eintrag.
   */
  teilVon?: string
  /**
   * Kein eigener Eintrag in der Seitenleiste (Chris 27.11.2026: Leiste wie im alten CRM). Erreichbar über Kopfzeile,
   * Konto-Menü oder Ctrl K, z. B. Handbuch, Assistent, Ausgangskorb; Einstellungen stehen unten in der Leiste.
   */
  ohneEintrag?: boolean
  /**
   * Auch sichtbar für alle, die diesen Bereich (id) sehen, z. B. «Lager» für alle mit Einkauf & Material. So braucht
   * ein neuer Eintrag keine neuen Häkchen in der Datenbank.
   */
  sichtbarWie?: string
  /** Name des Eintrags in der Seitenleiste, wenn andere Bereiche `teilVon` hierher zeigen (z. B. «Verträge»). */
  sammeltitel?: Zweisprachig
  /**
   * Für alle ausgeblendet, nicht gelöscht (z. B. Posteingang, Chris 1.12.2026: «das machen wir im outlook»). Kein
   * Eintrag, keine Suche, keine Karten; Daten und Einstellungen bleiben.
   */
  ausgeblendet?: boolean
}

/**
 * Nummer einer Bau-Phase. Nachträglich eingeschobene Phasen bekommen einen Buchstaben (z.B. "8b"),
 * damit die freigegebene Nummerierung 0–16 gleich bleibt.
 */
export type Phasennummer = number | `${number}${'a' | 'b' | 'c'}`
