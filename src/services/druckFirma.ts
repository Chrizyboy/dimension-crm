import i18n from 'i18next'
import type { Mandant } from '@/lib/mandat'
import { useMandat } from '@/stores/mandat'

/** Name und Logo, mit denen ein Ausdruck (PDF, Druckansicht) die Firma zeigt. */
export interface DruckFirma {
  /** Firmenname für Fusszeilen, PDF-Autor und Titel. */
  name: string
  /** Logo auf hellem Grund; Dimension hat eines je Sprache, Halora eines für beide. */
  logo: (sprache: 'de' | 'fr') => string
  /** Briefkopf (Firma, Strasse, Ort) je Sprache; Halora hat nur Muri. */
  adresse: (sprache: 'de' | 'fr') => string[]
}

const FIRMEN: Record<Mandant, DruckFirma> = {
  dimension: {
    name: 'Dimension Solaire',
    logo: (sprache) => `./logo/logo-hell-${sprache}.png`,
    adresse: (sprache) =>
      sprache === 'fr'
        ? ['Dimension Solaire Sàrl', 'Chemin des Crêts 4', '1630 Bulle']
        : ['Dimension Solaire GmbH', 'Luzernerstrasse 35', '5630 Muri AG'],
  },
  // Chris 30.12.2026: Firma im Mandat Halora heisst überall «Halora Energie AG», Sitz Aarauerstrasse 7 in Muri.
  halora: {
    name: 'Halora Energie AG',
    logo: () => './halora/logo-hell.png',
    adresse: () => ['Halora Energie AG', 'Aarauerstrasse 7', '5630 Muri AG'],
  },
}

/**
 * Firma für Ausdrucke im aktiven Mandat (Chris 31.12.2026: im Mandat Halora alle Ausdrucke auf Halora, auch
 * interne). Werkvertrag und Rechnung haben eigene Halora-Vorlagen (Entscheid 0075); alle anderen Ausdrucke holen
 * Name und Logo hier, damit kein «Dimension Solaire» fest im Code steht. Ohne Angabe gilt das Mandat, in dem die
 * Person gerade arbeitet.
 */
export function druckFirma(mandant: Mandant = useMandat.getState().aktiv): DruckFirma {
  return FIRMEN[mandant]
}

/**
 * Setzt `{{eigeneFirma}}` in allen Texten (z. B. Kunden-Mails zu Offerte, Werkvertrag, Rapport) auf die Firma des
 * aktiven Mandats und folgt dem Umschalter. Warum global: so kann kein Aufruf die Firma vergessen, und im Mandat
 * Dimension bleibt der Text wörtlich wie bisher («Dimension Solaire»). Eigener Name statt `firma`, weil `{{firma}}` in anderen Texten fremde Firmen meint (Lieferant, Gesellschaft).
 * Gibt die Abmeldung zurück (für Tests).
 */
export function starteFirmaInTexten(): () => void {
  const setze = (m: Mandant) => {
    const opt = i18n.options.interpolation ?? {}
    opt.defaultVariables = { ...opt.defaultVariables, eigeneFirma: FIRMEN[m].name }
    i18n.options.interpolation = opt
  }
  setze(useMandat.getState().aktiv)
  return useMandat.subscribe((z) => {
    setze(z.aktiv)
  })
}
