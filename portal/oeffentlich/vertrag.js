// Werkvertrag im Portal verbindlich bestätigen: lesen, zwei Erklärungen anhaken, Code anfordern, Code eingeben.
// Die Regeln (wer darf, Frist, einmal gültiger Code, genau ein Abschluss) stehen in der Datenbank. Die Seite zeigt
// nur, was die Datenbank sagt, und sperrt jeden Knopf, solange seine Anfrage läuft.

import { ruf } from './api.js'
import { h, karte, marke, tagKurz, zeichen } from './bausteine.js'
import { fuelle } from './texte.js'
import { oeffneDokument } from './unterlagen.js'

/** Wo die Person im Ablauf steht. Gilt für eine Fassung; bei einer anderen beginnt der Ablauf neu. */
const lage = { fassung: '', zustimmung: false, berechtigung: false, gesendet: null, meldung: '', fertig: '' }

/** Liste der Personen, die bestätigen müssen, mit ihrem Stand. */
function personen(t, liste) {
  return h(
    'ul',
    { klasse: 'zeilen' },
    liste.map((u) =>
      h(
        'li',
        null,
        h(
          'div',
          { klasse: 'zeile-text' },
          h('strong', null, u.ich ? `${u.name} (${t.sie})` : u.name),
          u.funktion ? h('small', null, u.funktion) : null,
        ),
        u.am
          ? marke(u.weg === 'papier' ? t.papier : fuelle(t.am, { tag: tagKurz(u.am) }), 'gut')
          : marke(t.offen, 'offen'),
      ),
    ),
  )
}

/**
 * Seite «Werkvertrag bestätigen» für eine Fassung.
 * @param {any} ctx
 * @param {string} id Fassung aus der Adresse
 * @returns {Node[]}
 */
export function zeigeVertrag(ctx, id) {
  const t = ctx.t.vertrag
  const d = (ctx.sicht.dokumente ?? []).find((x) => x.id === id && x.art === 'werkvertrag')
  const zurueck = h('a', { klasse: 'textlink', href: '#unterlagen' }, t.zurueck)
  if (!d)
    return [
      h('h1', { klasse: 'seitentitel' }, t.titel),
      h('section', { klasse: 'karte' }, h('p', null, t.gruende.dokument), zurueck),
    ]
  if (lage.fassung !== id)
    Object.assign(lage, {
      fassung: id,
      zustimmung: false,
      berechtigung: false,
      gesendet: null,
      meldung: '',
      fertig: '',
    })

  const u = d.unterschrift
  const kiste = h('div', { klasse: 'stapel' })
  const meldung = () =>
    lage.meldung
      ? h('p', { klasse: 'notiz ernst', role: 'alert' }, zeichen('warnung'), h('span', null, lage.meldung))
      : null

  /** Sperrt den Knopf, solange die Anfrage läuft: ein Doppelklick löst genau eine Anfrage aus. */
  const waehrend = async (knopf, arbeit) => {
    if (knopf.disabled) return
    knopf.disabled = true
    try {
      await arbeit()
    } finally {
      if (knopf.isConnected) knopf.disabled = false
    }
  }

  const lesen = () => {
    const fehler = h('p', { klasse: 'meldung', role: 'alert' })
    const knopf = h('button', { type: 'button', klasse: 'knopf dunkel voll' }, zeichen('datei'), t.oeffnen)
    knopf.addEventListener(
      'click',
      () => void waehrend(knopf, async () => void (fehler.textContent = await oeffneDokument(ctx, d.id))),
    )
    // Nach der Bestätigung ist es kein Schritt mehr, nur noch das Dokument zum Nachlesen.
    const fertig = lage.fertig || u?.ich === 'unterzeichnet' || u?.stand === 'unterzeichnet'
    if (fertig) return karte(d.titel ?? t.oeffnen, null, knopf, fehler)
    return karte(t.schritt1, null, h('p', null, t.lesen), h('p', { klasse: 'leise' }, d.titel ?? ''), knopf, fehler)
  }

  const erklaeren = () => {
    const knopf = h(
      'button',
      { klasse: 'knopf haupt voll', disabled: !(lage.zustimmung && lage.berechtigung) },
      t.anfordern,
    )
    const haken = (name) => {
      const feld = h('input', { type: 'checkbox', id: `f-${name}`, checked: lage[name] })
      feld.addEventListener('change', () => {
        lage[name] = feld.checked
        knopf.disabled = !(lage.zustimmung && lage.berechtigung)
      })
      return h('label', { klasse: 'haken', for: `f-${name}` }, feld, h('span', null, u.erklaerungen?.[name] ?? ''))
    }
    return karte(
      t.schritt2,
      null,
      h(
        'form',
        {
          novalidate: true,
          onsubmit: (e) => {
            e.preventDefault()
            if (!(lage.zustimmung && lage.berechtigung)) return
            void waehrend(knopf, async () => {
              const r = await ruf('unterschrift-code', { fassung: d.id, zustimmung: true, berechtigung: true })
              if (r.status === 401) return ctx.abgelaufen()
              if (r.status === 200) Object.assign(lage, { gesendet: r.daten, meldung: '' })
              else lage.meldung = t.gruende[r.daten.fehler] ?? ctx.fehlerText(r)
              zeichneKiste()
              kiste.querySelector('#f-vcode, [role=alert]')?.focus?.()
            })
          },
        },
        haken('zustimmung'),
        haken('berechtigung'),
        knopf,
      ),
      h('p', { klasse: 'leise oben' }, t.papierweg),
    )
  }

  const bestaetigen = () => {
    const g = lage.gesendet
    const feld = h('input', {
      type: 'text',
      id: 'f-vcode',
      autocomplete: 'one-time-code',
      inputmode: 'numeric',
      maxlength: '6',
      required: true,
    })
    const knopf = h('button', { klasse: 'knopf haupt voll', disabled: true }, zeichen('stift'), t.bestaetigen)
    feld.addEventListener('input', () => {
      feld.value = feld.value.replace(/\D/g, '').slice(0, 6)
      knopf.disabled = feld.value.length !== 6
    })
    return karte(
      t.schritt3,
      null,
      h(
        'p',
        { klasse: 'notiz gut', role: 'status' },
        fuelle(g.kanal === 'sms' ? t.gesendetSms : t.gesendetMail, { an: g.an ?? '', min: g.gueltig_min ?? 10 }),
      ),
      h(
        'form',
        {
          novalidate: true,
          onsubmit: (e) => {
            e.preventDefault()
            if (feld.value.length !== 6) return
            void waehrend(knopf, async () => {
              const r = await ruf('unterschreiben', { fassung: d.id, code: feld.value })
              if (r.status === 401 && r.daten.fehler === 'sitzung') return ctx.abgelaufen()
              if (r.status === 200) {
                Object.assign(lage, {
                  fertig: r.daten.stand === 'unterzeichnet' ? t.fertig : t.fertigTeil,
                  gesendet: null,
                  meldung: '',
                })
                // Den Stand neu aus der Datenbank holen: Start und Unterlagen zeigen danach dasselbe.
                return ctx.neuLaden()
              }
              lage.meldung = r.status === 401 ? t.falsch : (t.gruende[r.daten.fehler] ?? ctx.fehlerText(r))
              zeichneKiste()
              kiste.querySelector('#f-vcode')?.focus()
            })
          },
        },
        h('div', { klasse: 'feld' }, h('label', { for: 'f-vcode' }, t.code), feld),
        knopf,
      ),
    )
  }

  const zeichneKiste = () => {
    const ich = u?.ich === 'unterzeichnet'
    const teile = [meldung()]
    if (lage.fertig || ich || u?.stand === 'unterzeichnet') {
      teile.push(
        h(
          'p',
          { klasse: 'notiz gut', role: 'status' },
          zeichen('haken'),
          h('span', null, lage.fertig || (ich ? t.schon : t.gruende.unterzeichnet)),
        ),
      )
    }
    teile.push(lesen())
    // Sobald jemand bestätigt hat, gibt es den Beleg. Ob diese Person ihn bekommt, prüft der Server.
    if (lage.fertig || u?.unterzeichner?.some((x) => x.am))
      teile.push(
        karte(
          t.belegTitel,
          null,
          h('p', null, t.belegText),
          h(
            'a',
            {
              klasse: 'knopf',
              href: `/api/beleg.pdf?f=${encodeURIComponent(d.id)}`,
              download: 'halora-bestaetigung.pdf',
            },
            zeichen('datei'),
            t.belegKnopf,
          ),
        ),
      )
    if (u?.kann && !lage.fertig) teile.push(erklaeren(), lage.gesendet ? bestaetigen() : null)
    else if (!u || (!ich && u.stand !== 'unterzeichnet' && !lage.fertig))
      teile.push(h('p', { klasse: 'notiz gold' }, d.offen ? t.nurLesen : t.gruende.frist))
    if (u?.unterzeichner?.length) teile.push(karte(t.personen, null, personen(t, u.unterzeichner)))
    kiste.replaceChildren(...teile.filter(Boolean))
  }

  zeichneKiste()
  return [h('h1', { klasse: 'seitentitel' }, t.titel), zurueck, kiste]
}
