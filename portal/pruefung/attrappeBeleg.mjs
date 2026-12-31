// Erfundene Tatsachen für den Beleg nach der Bestätigung, in der Form von `portal_beleg`.

/**
 * @param {{ unterzeichnet: string | null, sprache?: string, zeichnung?: unknown }} welt
 * @returns {Record<string, unknown>}
 */
export function belegDaten(welt) {
  return {
    absender: 'Halora Energie',
    sprache: welt.sprache ?? 'de',
    art: 'werkvertrag',
    titel: 'Werkvertrag H-2027-0042',
    nummer: 'H-2027-0042',
    fassung: 1,
    freigegeben_am: '2027-01-18T10:00:00Z',
    sha256: '3b7e'.repeat(16),
    stand: 'unterzeichnet',
    abgeschlossen_am: welt.unterzeichnet,
    unterzeichner: [
      {
        name: 'Hans Meier',
        funktion: 'eigentuemer',
        am: welt.unterzeichnet,
        weg: 'portal',
        kanal: 'sms',
        ich: true,
        zeichnung: welt.zeichnung ?? null,
      },
    ],
    erklaerungen: {
      zustimmung: 'Ich habe den Werkvertrag und die Bedingungen gelesen und bin damit einverstanden.',
      berechtigung: 'Ich bin berechtigt, diesen Vertrag für das genannte Gebäude abzuschliessen.',
    },
  }
}
