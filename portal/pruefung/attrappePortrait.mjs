// Attrappe: Die Ansprechperson hat ein Bild von sich hinterlegt (nur wenn ein Test das einschaltet). Das Bild ist
// erfunden (von einer KI erzeugt, zeigt keinen echten Menschen), der Name ebenso. Echte Fotos von Mitarbeitenden
// liegen nie im Repository: Jede Person lädt ihr Bild selbst in «Mein Konto» hoch.

const NAME = 'Jonas Beispiel'
const BILD =
  'data:image/webp;base64,' +
  [
    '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',
  ].join('')

/** Gleiche Form wie `portal_sicht.portraits` (Name → Bild) samt der Ansprechperson dazu. */
export function portraitSicht(welt) {
  if (!welt.portrait) return {}
  return { ansprechperson: { name: NAME, email: 'beratung@test.local' }, portraits: { [NAME]: BILD } }
}
