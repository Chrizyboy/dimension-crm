// Teil der Attrappe: dieselbe Offerte als Wärmepumpe, Klimaanlage oder Dachsanierung. Ändert nur die Namen in der
// fertigen Kundensicht (Titel, Varianten, Optionen), damit sich die Bilder dieser Gewerke prüfen lassen; Schlüssel und
// Preise bleiben die der Solar-Offerte. Regeln zwischen den Optionen gibt es hier keine. Alles erfunden.

/** Titel DE/FR, Varianten A–C (Titel DE, Titel FR, Text DE, Text FR), Optionen in der Reihenfolge a…1 bis a…5 */
const GEWERKE = {
  waermepumpe: {
    titel: ['Wärmepumpe', 'Pompe à chaleur'],
    varianten: [
      [
        'Luft-Wasser-Wärmepumpe, aussen aufgestellt',
        'Pompe à chaleur air-eau, pose extérieure',
        'Das Gerät steht neben dem Haus.',
        'L’appareil est placé à côté de la maison.',
      ],
      [
        'Luft-Wasser-Wärmepumpe, innen aufgestellt',
        'Pompe à chaleur air-eau, pose intérieure',
        'Das Gerät steht im Technikraum.',
        'L’appareil est placé au local technique.',
      ],
      [
        'Sole-Wasser-Wärmepumpe mit Erdsonde',
        'Pompe à chaleur géothermique',
        'Wärme aus dem Boden, mit Bohrung.',
        'Chaleur du sol, avec forage.',
      ],
    ],
    optionen: [
      ['Warmwasserspeicher 300 l', 'Chauffe-eau 300 l'],
      ['Pufferspeicher 200 l', 'Accumulateur tampon 200 l'],
      ['Rückbau der alten Ölheizung', 'Démontage de l’ancien chauffage au mazout'],
      ['Raumregler mit App', 'Thermostat d’ambiance avec application'],
    ],
  },
  klima: {
    titel: ['Klimaanlage', 'Climatisation'],
    varianten: [
      [
        'Klimaanlage für einen Raum',
        'Climatisation pour une pièce',
        'Ein Wandgerät im Wohnzimmer.',
        'Un appareil mural au salon.',
      ],
      [
        'Multi-Split für 3 Räume',
        'Multi-split pour 3 pièces',
        'Drei Innengeräte an einem Aussengerät.',
        'Trois unités intérieures sur une unité extérieure.',
      ],
      [
        'Klimaanlage mit Truhengerät',
        'Climatisation avec console',
        'Das Gerät steht am Boden unter dem Fenster.',
        'L’appareil est posé au sol sous la fenêtre.',
      ],
    ],
    optionen: [
      ['Klima-Wandgerät fürs Schlafzimmer', 'Climatisation, appareil mural pour la chambre'],
      ['Truhengerät fürs Kinderzimmer', 'Climatisation, console pour la chambre d’enfant'],
      ['Deckenkassette fürs Büro', 'Climatisation, cassette de plafond pour le bureau'],
    ],
  },
  dach: {
    titel: ['Dachsanierung', 'Rénovation de toiture'],
    varianten: [
      ['Neue Ziegel', 'Nouvelles tuiles', 'Das Dach wird neu eingedeckt.', 'Le toit reçoit une nouvelle couverture.'],
      [
        'Neue Ziegel mit Dämmung',
        'Nouvelles tuiles avec isolant',
        'Dazu eine Dämmung zwischen den Sparren.',
        'Avec un isolant entre les chevrons.',
      ],
      [
        'Neue Ziegel mit Dachfenstern',
        'Nouvelles tuiles avec fenêtres de toit',
        'Dazu zwei Dachfenster.',
        'Avec deux fenêtres de toit.',
      ],
    ],
    optionen: [
      ['Dachfenster', 'Fenêtre de toit'],
      ['Dämmung zwischen den Sparren', 'Isolant entre les chevrons'],
      ['Neue Dachrinnen und Fallrohre', 'Nouvelles gouttières et descentes'],
      ['Gerüst mit Schutznetz', 'Échafaudage avec filet de protection'],
    ],
  },
}

/** Für die Tests: Die Offerte ist eine Wärmepumpe (`waermepumpe`), Klimaanlage (`klima`) oder Dachsanierung (`dach`). */
export function gewerkAn(welt, art) {
  welt.gewerk = art
}

/**
 * Benennt die fertige Kundensicht auf das eingeschaltete Gewerk um.
 * @param {any} welt
 * @param {any} sicht
 */
export function gewerkSicht(welt, sicht) {
  const g = GEWERKE[welt.gewerk]
  if (!g) return sicht
  const s = welt.sprache === 'fr' ? 1 : 0
  // «Offerte Solaranlage» heisst hier «Offerte Wärmepumpe» usw., sonst passt der Titel nicht zu den Bildern.
  const umbenannt = (titel) =>
    String(titel ?? '').replace(/Solaranlage( mit Speicher)?|installation solaire( avec batterie)?/i, g.titel[s])
  return {
    ...sicht,
    dokumente: (sicht.dokumente ?? []).map((d) => ({ ...d, titel: umbenannt(d.titel) })),
    wahl: (sicht.wahl ?? []).map((w) => ({
      ...w,
      titel: g.titel[s],
      optionen: w.optionen
        .map((o) => ({ o, namen: g.optionen[Number(o.k.slice(-1)) - 1] }))
        .filter((x) => x.namen)
        .map(({ o, namen }) => ({ ...o, name: namen[s], gruppe: g.titel[s], braucht: [], nicht_mit: [] })),
    })),
    varianten: (sicht.varianten ?? []).map((v) => ({
      ...v,
      liste: v.liste.map((x, i) => {
        // Ohne kWp und Batterie: die gibt es nur bei der Solaranlage.
        const ohne = Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'kwp' && k !== 'batterie'))
        return { ...ohne, titel: g.varianten[i][s], text: g.varianten[i][s + 2] }
      }),
    })),
  }
}
