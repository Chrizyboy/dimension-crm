import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Sprache } from '@/types/modul'

/**
 * Übersetzungen DE/FR mit festen Schlüsseln (statt der Laufzeit-Übersetzung der Vorlage).
 * Ein Test prüft, dass beide Sprachen dieselben Schlüssel haben.
 *
 * Die Texte sind je rund 200 KB gross. Damit der Start schneller geht, liegen sie in eigenen Dateien: Vor der
 * ersten Ansicht wird nur die eigene Sprache geladen, die andere gleich danach im Hintergrund (Kundendokumente
 * und Mails in der Sprache des Kunden brauchen beide).
 */
const DATEIEN: Record<Sprache, () => Promise<{ default: Record<string, unknown> }>> = {
  de: () => import('./de.json'),
  fr: () => import('./fr.json'),
}

void i18n.use(initReactI18next).init({
  resources: {},
  partialBundledLanguages: true,
  lng: 'de',
  fallbackLng: 'de',
  // «eigeneFirma» (unsere Firma in Kunden-Mails) setzt starteFirmaInTexten() je Mandat; bis dahin der bisherige Name.
  interpolation: { escapeValue: false, defaultVariables: { eigeneFirma: 'Dimension Solaire' } },
})

const laufend = new Map<Sprache, Promise<void>>()

/** Lädt die Texte einer Sprache (einmal); danach übersetzen `t` und `getFixedT` in dieser Sprache. */
export function ladeSprache(sprache: Sprache): Promise<void> {
  if (i18n.hasResourceBundle(sprache, 'translation')) return Promise.resolve()
  let p = laufend.get(sprache)
  if (!p) {
    p = DATEIEN[sprache]().then((m) => {
      i18n.addResourceBundle(sprache, 'translation', m.default, true, true)
    })
    laufend.set(sprache, p)
  }
  return p
}

/**
 * Für den Start: erst die eigene Sprache (die Ansicht wartet darauf), die andere, sobald der Browser nichts
 * mehr zu tun hat (spätestens nach 3 s), damit sie am Handy nicht mit den Daten der ersten Ansicht um die Leitung
 * kämpft.
 */
export async function starteSprachen(eigene: Sprache): Promise<void> {
  await ladeSprache(eigene)
  await i18n.changeLanguage(eigene)
  const andere = () => void ladeSprache(eigene === 'de' ? 'fr' : 'de')
  if (typeof requestIdleCallback === 'function') requestIdleCallback(andere, { timeout: 3000 })
  else setTimeout(andere, 1000)
}

export default i18n
