import MeinKonto from './MeinKonto'

/**
 * «Mein Konto» als erster Bereich der Einstellungen (wie V234: Reiter «Mein Konto» zuerst, darunter für die
 * Administration die Firmen-Einstellungen). Die Rückkehr von Microsoft landet weiter auf `#/konto`.
 */
export default function KontoBereich() {
  return <MeinKonto onMicrosoftGelesen={() => undefined} />
}
