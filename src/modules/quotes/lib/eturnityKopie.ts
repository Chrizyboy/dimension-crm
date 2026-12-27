import { formatTelefon } from '@/lib/format'
import type { Eingang } from '../types'

/** Beschriftungen in der Sprache der Person, die kopiert. */
export interface KopieTexte {
  kunde: string
  adresse: string
  telefon: string
  interesse: string
  kommentar: string
  hinweis: string
  notiz: string
}

/**
 * Alles, was Andy für ein neues Eturnity-Projekt braucht, als Text zum Einfügen (eine Angabe pro Zeile).
 * Leere Angaben fallen weg, damit nichts Falsches in Eturnity landet. Warum Text statt Schnittstelle:
 * Eturnity bietet keine offene Schnittstelle zum Anlegen (docs/eturnity.md).
 */
export function eturnityText(e: Eingang, texte: KopieTexte, interesseText: (schluessel: string) => string): string {
  const adresse = [e.strasse, [e.plz, e.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const zeilen: [string, string | null][] = [
    [texte.kunde, e.name],
    [texte.adresse, adresse || null],
    [texte.telefon, e.telefon ? formatTelefon(e.telefon) : null],
    [texte.interesse, e.interesse.length > 0 ? e.interesse.map(interesseText).join(', ') : null],
    [texte.kommentar, e.kommentarKunde],
    [texte.hinweis, e.hinweis],
    [texte.notiz, e.notizIntern],
  ]
  return zeilen
    .filter((z): z is [string, string] => Boolean(z[1]?.trim()))
    .map(([l, w]) => `${l}: ${w.trim()}`)
    .join('\n')
}

/** Adresse für die Suche in Eturnity (Strasse, PLZ Ort), sonst leer. */
export function eturnityAdresse(e: Pick<Eingang, 'strasse' | 'plz' | 'ort'>): string {
  return [e.strasse, [e.plz, e.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')
}
