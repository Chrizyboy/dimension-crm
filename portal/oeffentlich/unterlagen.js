// Unterlagen: die freigegebenen Fassungen von Offerte und Werkvertrag. Die Datei selbst kommt über einen Link, der
// nach einer Minute erlischt; die Datenbank vermerkt jedes Öffnen.

import { oeffneDatei } from './api.js'
import { terminKnopf } from './anfrage.js'
import { adresse, h, karte, marke, spalten, tagKurz, zeichen } from './bausteine.js'
import { bildKarte, vorhabenBild } from './bilder.js'
import { hochladenKarte } from './hochladen.js'
import { protokolleKarte, protokolleVon } from './protokolle.js'
import { zahlungenKarte } from './rechnungen.js'
import { fuelle } from './texte.js'
import { variantenKarten } from './varianten.js'

/**
 * Öffnet die freigegebene Fassung einer Offerte oder eines Werkvertrags.
 * @returns {Promise<string>} Fehlertext oder leer
 */
export const oeffneDokument = (ctx, fassung) => oeffneDatei(ctx, 'dokument', { fassung }, ctx.t.unterlagen.nichtDa)

/** Stand der Unterschrift als Marke, oder nichts, wenn dieses Dokument nicht unterschrieben wird. */
function standMarke(t, u) {
  if (!u) return null
  if (u.stand === 'unterzeichnet' || u.ich === 'unterzeichnet') return marke(t.unterzeichnet, 'gut')
  if (u.kann) return marke(t.wartetSie, 'laeuft')
  return u.stand === 'teil' || u.stand === 'offen' ? marke(t.wartetAndere, 'offen') : null
}

/** Eine Zeile mit Titel, Fassung, Frist und den Knöpfen. */
function zeile(ctx, d, meldung) {
  const t = ctx.t.unterlagen
  const frist = d.annahme_bis ? (d.offen ? fuelle(t.bis, { tag: tagKurz(d.annahme_bis) }) : t.vorbei) : ''
  const fertig = d.unterschrift?.stand === 'unterzeichnet'
  const oeffnen = h(
    'button',
    {
      type: 'button',
      klasse: 'knopf klein',
      onclick: async () => {
        oeffnen.disabled = true
        meldung.textContent = await oeffneDokument(ctx, d.id)
        oeffnen.disabled = false
      },
    },
    zeichen('datei'),
    t.oeffnen,
  )
  return h(
    'li',
    null,
    h(
      'div',
      { klasse: 'zeile-text' },
      h('strong', null, d.titel || (d.art === 'werkvertrag' ? ctx.t.unterlagen.vertraege : ctx.t.unterlagen.offerten)),
      h(
        'small',
        null,
        [fuelle(t.fassung, { n: d.fassung, tag: tagKurz(d.freigegeben_am) }), fertig ? '' : frist]
          .filter(Boolean)
          .join(' · '),
      ),
      // Ein Richtpreis ist keine Offerte zum Bestellen: Das sagt die Zeile, nicht nur der Titel.
      d.richtpreis ? marke(ctx.t.anfrage.richtpreis.marke, 'offen') : null,
      standMarke(t, d.unterschrift),
    ),
    h(
      'div',
      { klasse: 'zeile-knoepfe' },
      d.unterschrift?.kann
        ? h('a', { klasse: 'knopf haupt klein', href: `#vertrag/${d.id}` }, zeichen('stift'), t.bestaetigen)
        : null,
      // Richtpreis: Der nächste Schritt ist der Termin bei der Kundin, nicht die Bestellung.
      d.richtpreis ? terminKnopf(ctx, d) : null,
      // Zusammenstellen, solange noch gewählt werden kann. Ist der Vertrag dazu unterschrieben, nicht mehr.
      (ctx.sicht.wahl ?? []).some((w) => w.fassung_id === d.id && w.vertrag?.stand !== 'unterzeichnet')
        ? h(
            'a',
            { klasse: 'knopf haupt klein', href: `#offerte/${d.id}` },
            zeichen('regler'),
            ctx.t.offerte.zusammenstellen,
          )
        : null,
      // Im Portal fertig unterschrieben: der Werkvertrag mit den Unterschriften darin. Sonst die gelesene Fassung.
      fertig && d.unterschrift.unterzeichner?.some((x) => x.weg === 'portal')
        ? h(
            'a',
            {
              klasse: 'knopf klein',
              href: `/api/werkvertrag.pdf?f=${encodeURIComponent(d.id)}`,
              download: 'halora-werkvertrag-unterschrieben.pdf',
            },
            zeichen('datei'),
            t.unterschrieben,
          )
        : oeffnen,
      // Der Nachweis der Unterschrift liegt bei den Unterlagen, nicht nur auf der Seite des Vertrags.
      d.art === 'werkvertrag' && d.unterschrift?.unterzeichner?.some((x) => x.am && x.weg !== 'papier')
        ? h(
            'a',
            {
              klasse: 'knopf klein',
              href: `/api/beleg.pdf?f=${encodeURIComponent(d.id)}`,
              download: 'halora-nachweis-unterschrift.pdf',
            },
            zeichen('schild'),
            ctx.t.vertrag.belegTitel,
          )
        : null,
      h('a', { klasse: 'knopf klein', href: `#hilfe/${d.id}` }, zeichen('hilfe'), ctx.t.anliegen.fragen),
    ),
  )
}

/**
 * Seite «Unterlagen».
 * @param {any} ctx
 * @returns {Node[]}
 */
export function zeigeUnterlagen(ctx) {
  const t = ctx.t.unterlagen
  const alle = ctx.sicht.dokumente ?? []
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  // Mit Varianten tragen diese die Bilder; sonst steht beim Richtpreis das Bild zum Vorhaben.
  const richtVarianten = (ctx.sicht.varianten ?? []).some((v) => v.richtpreis && (v.liste ?? []).length > 1)
  const gruppe = (titel, art, richtpreis = false) => {
    const liste = alle.filter((d) => d.art === art && !!d.richtpreis === richtpreis)
    if (!liste.length) return null
    const inhalt = [
      richtpreis ? h('p', { klasse: 'leise' }, ctx.t.anfrage.richtpreis.hinweis) : null,
      h(
        'ul',
        { klasse: 'zeilen' },
        liste.map((d) => zeile(ctx, d, meldung)),
      ),
    ]
    return richtpreis && !richtVarianten
      ? bildKarte(titel, vorhabenBild(liste[0].titel, ctx.t.beispielbild), null, ...inhalt)
      : karte(titel, null, ...inhalt)
  }
  const haeuser = ctx.sicht.gebaeude ?? []
  return [
    h('h1', { klasse: 'seitentitel' }, t.titel),
    meldung,
    spalten(
      [
        alle.length || protokolleVon(ctx).length ? null : h('section', { klasse: 'karte' }, h('p', null, t.leer)),
        gruppe(t.vertraege, 'werkvertrag'),
        // In der Hauptspalte, damit eine offene Rechnung am Handy nicht ganz unten steht.
        zahlungenKarte(ctx),
        gruppe(t.offerten, 'offerte'),
        // Mehrere Varianten einer Offerte: direkt unter der Offerte, zum Vergleichen und Wählen.
        ...variantenKarten(ctx, meldung, false),
        gruppe(ctx.t.anfrage.richtpreis.gruppe, 'offerte', true),
        ...variantenKarten(ctx, meldung, true),
        protokolleKarte(ctx, meldung),
        hochladenKarte(ctx),
      ],
      [
        haeuser.length
          ? karte(
              t.gebaeude,
              null,
              h(
                'ul',
                { klasse: 'zeilen' },
                haeuser.map((g) => h('li', null, h('div', { klasse: 'zeile-text' }, h('strong', null, adresse(g))))),
              ),
            )
          : null,
      ],
    ),
  ]
}
