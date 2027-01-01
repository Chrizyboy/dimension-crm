// Feinere Bilder für Wärmepumpe, Klima und Dach (Chris, 1.1.2027: auch dort sollen die Bilder unterschiedlich und
// vergleichbar sein). Je Gewerk gibt es «Typen» (Erdsonde, Innenaufstellung, Truhengerät, Flachdach …), die das Bild
// des Gewerks verfeinern, und «Zubehör» (Warmwasser, Pufferspeicher, Dachfenster, Gerüst …), das sein eigenes Bild
// nur bekommt, wenn es die Hauptsache des Namens ist: «Dachfenster» zeigt das Dachfenster, «Dachsanierung mit
// Dachfenster» das neue Dach. Die Hauptart (`waermepumpe`, `klima`, `dach`) bleibt, wie `bilder.js` sie erkennt.

const GRUPPEN = {
  waermepumpe: {
    wort: /w(ä|ae)rmepumpe|pompe à chaleur|heizung|chauffage|luft.?wasser|sole.?wasser|air.?eau/i,
    // [Bild, Muster, gilt nur zusammen mit dem Wort des Gewerks]
    typen: [
      ['wp-erdsonde', /erdsonde|erdw(ä|ae)rme|sole.?wasser|g(é|e)otherm/i, false],
      ['wp-innen', /innen ?auf(ge)?stell|pose int(é|e)rieure|install\p{L}* (à l.)?int(é|e)rieur/iu, true],
      ['wp-aussen', /aussen ?auf(ge)?stell|aussen(ger(ä|ae)t|einheit)|ext(é|e)rieur/i, true],
    ],
    zubehoer: [
      ['warmwasser', /(warm|brauch|trink)wasser|boiler|chauffe-eau|eau chaude|ballon/i],
      ['puffer', /puffer|w(ä|ae)rmespeicher|accumulateur|tampon/i],
      [
        'rueckbau',
        /r(ü|ue)ckbau|demontage|entsorg|(ö|oe)l(tank|heizung|kessel)|alte heizung|d(é|e)montage|d(é|e)pose/i,
      ],
      ['regelung', /thermostat|raumregler|(heizungs)?regelung|r(é|e)gulation/i],
    ],
    // Neutrale Bilder des Gewerks, wenn mehrere Varianten dasselbe sagen: keines behauptet eine Bauart.
    reihe: ['waermepumpe', 'wp-aussen', 'regelung', 'warmwasser'],
  },
  klima: {
    wort: /klima|climatis|split/i,
    typen: [
      ['klima-kassette', /kassette|deckenger(ä|ae)t|cassette|plafonnier/i, true],
      ['klima-truhe', /truhe|bodenger(ä|ae)t|standger(ä|ae)t|console|all(è|e)ge/i, true],
      [
        'klima-multi',
        /multi.?split|mehrere r(ä|ae)ume|[2-9] (r(ä|ae)ume|zimmer|innenger|pi(è|e)ces)|plusieurs pi(è|e)ces/i,
        true,
      ],
      ['klima-wand', /wandger(ä|ae)t|innenger(ä|ae)t|mural/i, true],
      ['klima-aussen', /aussen(ger(ä|ae)t|einheit)|unité ext(é|e)rieure/i, true],
    ],
    zubehoer: [],
    reihe: ['klima-wand', 'klima-aussen', 'klima-multi'],
  },
  dach: {
    wort: /dach|toit|spengler|ferblant/i,
    typen: [
      ['dach-flach', /flachdach|toit plat|begr(ü|ue)n|v(é|e)g(é|e)talis/i, false],
      ['dach-ziegel', /ziegel|eindeck|neu ?deck|tuile|couverture/i, false],
    ],
    zubehoer: [
      ['dach-fenster', /dachfenster|oberlicht|fen(ê|e)tres? de toit|lucarne/i],
      ['dach-daemmung', /d(ä|ae)mm|isolant|isolation (de la |du )?toit/i],
      ['dach-spengler', /spengler|dachrinne|regenrinne|fallrohr|ferblant|goutti|ch(é|e)neau/i],
      ['dach-geruest', /ger(ü|ue)st|(é|e)chafaud/i],
    ],
    reihe: ['dach-ziegel', 'dach-geruest', 'dach-spengler'],
  },
}

/**
 * Das feinere Bild zu einem Namen aus Wärmepumpe, Klima oder Dach.
 * @param {string} text Name ohne das, was ausdrücklich nicht dabei ist («ohne …»)
 * @param {string | null} art Hauptart, wie `bilder.js` sie erkannt hat
 * @returns {{ art: string, thema: string, wuensche: string[] } | null} Gewerk, Bild und die Bilder, die danach
 *   in Frage kommen (für Listen, in denen kein Bild zweimal stehen soll); `null`, wenn der Name zu keinem der drei
 *   Gewerke gehört
 */
export function feinZu(text, art) {
  for (const [gruppe, g] of Object.entries(GRUPPEN)) {
    if (art && art !== gruppe) continue
    const typ = g.typen.find(([, muster, nurMitWort]) => (!nurMitWort || art === gruppe) && muster.test(text))?.[0]
    const zubehoer = g.zubehoer
      .flatMap(([name, muster]) => {
        const m = muster.exec(text)
        return m ? [{ name, ab: m.index }] : []
      })
      .sort((a, b) => a.ab - b.ab)
    if (!art && !typ && !zubehoer.length) continue
    // Das Zubehör ist die Hauptsache, wenn es vor dem Wort des Gewerks steht oder direkt daran hängt
    // («Dachfenster», «Dach dämmen», «Heizungsregelung»), und immer, wenn das Gewerk gar nicht genannt ist.
    const wort = g.wort.exec(text)
    const vorn = zubehoer[0] && (!wort || zubehoer[0].ab <= wort.index + wort[0].length + 2) ? zubehoer[0].name : null
    const thema = vorn ?? typ ?? g.reihe[0]
    return {
      art: gruppe,
      thema,
      wuensche: [...new Set([thema, typ, ...zubehoer.map((z) => z.name), ...g.reihe])].filter(Boolean),
    }
  }
  return null
}
