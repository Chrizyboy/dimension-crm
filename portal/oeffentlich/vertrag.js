// Werkvertrag im Portal verbindlich unterschreiben: lesen, zwei Erklärungen anhaken, von Hand unterschreiben,
// Code anfordern, Code eingeben.
// Die Regeln (wer darf, Frist, einmal gültiger Code, genau ein Abschluss) stehen in der Datenbank. Die Seite zeigt
// nur, was die Datenbank sagt, und sperrt jeden Knopf, solange seine Anfrage läuft.

import { ruf } from './api.js'
import { h, karte, marke, tagKurz, zeichen } from './bausteine.js'
import { fuelle } from './texte.js'
import { rueckmeldung } from './start.js'
import { oeffneDokument } from './unterlagen.js'
import { istUnterschrift, unterschriftBild, unterschriftFeld } from './unterschriftFeld.js'

/** Wo die Person im Ablauf steht. Gilt für eine Fassung; bei einer anderen beginnt der Ablauf neu. */
const lage = {
  fassung: '',
  zustimmung: false,
  berechtigung: false,
  striche: [],
  gesendet: null,
  meldung: '',
  fertig: '',
}

/** Liste der Personen, die unterschreiben müssen, mit ihrem Stand. */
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
          t.funktion[u.funktion] ? h('small', null, t.funktion[u.funktion]) : null,
          unterschriftBild(u.zeichnung, fuelle(t.bildVon, { name: u.name })),
        ),
        u.am
          ? marke(u.weg === 'papier' ? t.papier : fuelle(t.am, { tag: tagKurz(u.am) }), 'gut')
          : marke(t.offen, 'offen'),
      ),
    ),
  )
}

/**
 * «So geht es weiter» nach der Unterschrift. Der Satz und der Tag kommen aus der Datenbank (Stand des Vorhabens), die
 * Seite verspricht nichts Eigenes. Steht eine Zahlung offen, führt ein Knopf direkt dorthin.
 */
function weiter(ctx) {
  const t = ctx.t.vertrag
  const v = (ctx.sicht.vorgaenge ?? []).find((x) => x.satz) ?? null
  const offen = [...(ctx.sicht.zahlungen ?? []).flatMap((z) => z.raten ?? []), ...(ctx.sicht.rechnungen ?? [])].some(
    (x) => x.stand === 'offen' || x.stand === 'teilbezahlt',
  )
  return karte(
    t.weiterTitel,
    { klasse: 'karte weiter' },
    h('p', null, v?.satz ?? t.weiterText),
    v ? rueckmeldung(ctx.t.start, v.rueckmeldung, ctx.sprache) : null,
    h(
      'div',
      { klasse: 'zeile-knoepfe' },
      offen
        ? h('a', { klasse: 'knopf dunkel', href: '#rechnungen' }, zeichen('datei'), ctx.t.rechnungen.ansehen)
        : null,
      h('a', { klasse: 'knopf', href: '#start' }, zeichen('haus'), t.weiterStart),
    ),
  )
}

/**
 * Seite «Werkvertrag unterschreiben» für eine Fassung.
 * @param {any} ctx
 * @param {string} id Fassung aus der Adresse
 * @returns {Node[]}
 */
export function zeigeVertrag(ctx, id) {
  const t = ctx.t.vertrag
  const vertraege = (ctx.sicht.dokumente ?? []).filter((x) => x.art === 'werkvertrag')
  // Ohne Kennung (Zurück-Taste, alter Link) oder mit einer Fassung, die ersetzt wurde: der Werkvertrag, der jetzt gilt.
  // Zuerst der, den die Person noch unterschreiben kann, sonst die jüngste Fassung.
  const aktuell =
    vertraege.find((x) => x.unterschrift?.kann) ??
    [...vertraege].sort((a, b) => ((a.freigegeben_am ?? '') < (b.freigegeben_am ?? '') ? 1 : -1))[0]
  const d = vertraege.find((x) => x.id === id) ?? aktuell
  const zurueck = h('a', { klasse: 'textlink', href: '#unterlagen' }, t.zurueck)
  if (!d)
    return [
      h('h1', { klasse: 'seitentitel' }, t.titelFertig),
      h('section', { klasse: 'karte' }, h('p', null, t.keiner), zurueck),
    ]
  // Ein Link auf eine Fassung, die ersetzt wurde: Die Seite sagt es und zeigt die Fassung, die jetzt gilt.
  const ersetzt = Boolean(id) && d.id !== id
  // Die Adresse zeigt danach die Fassung, die wirklich offen ist.
  if (d.id !== id) history.replaceState(null, '', `#vertrag/${d.id}`)
  id = d.id
  if (lage.fassung !== id)
    Object.assign(lage, {
      fassung: id,
      zustimmung: false,
      berechtigung: false,
      striche: [],
      gesendet: null,
      meldung: '',
      fertig: '',
    })

  const u = d.unterschrift
  // Der Vertrag aus der Auswahl in der Offerte: Dazu weiss die Sicht, wer für uns unterschreibt.
  const ausWahl = (ctx.sicht.wahl ?? []).find((x) => x.vertrag?.fassung_id === d.id)
  const wahl = ausWahl?.vertrag.moeglich ? ausWahl : null
  const kiste = h('div', { klasse: 'stapel' })
  const titel = h('h1', { klasse: 'seitentitel' }, t.titel)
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
    // Nach der Unterschrift ist es kein Schritt mehr, nur noch das Dokument zum Nachlesen.
    const fertig = lage.fertig || u?.ich === 'unterzeichnet' || u?.stand === 'unterzeichnet'
    if (fertig) return karte(d.titel ?? t.oeffnen, null, knopf, fehler)
    return karte(
      t.schritt1,
      null,
      h('p', null, t.lesen),
      h('p', { klasse: 'leise' }, d.titel ?? ''),
      knopf,
      fehler,
      // Entstand der Vertrag aus der Auswahl in der Offerte, lässt sie sich bis zur Unterschrift ändern.
      wahl && u?.kann
        ? h(
            'p',
            { klasse: 'leise oben' },
            t.ausAuswahl,
            ' ',
            h('a', { klasse: 'textlink', href: `#offerte/${wahl.fassung_id}` }, t.auswahl),
          )
        : null,
    )
  }

  const erklaeren = () => {
    // Von Hand unterschrieben wird nur, wenn die Datenbank es verlangt (Schalter der Firma).
    const vonHand = u.zeichnung === true
    const bereit = () => lage.zustimmung && lage.berechtigung && (!vonHand || istUnterschrift(lage.striche))
    const knopf = h('button', { klasse: 'knopf haupt voll', disabled: !bereit() }, t.anfordern)
    const haken = (name) => {
      const feld = h('input', { type: 'checkbox', id: `f-${name}`, checked: lage[name] })
      feld.addEventListener('change', () => {
        lage[name] = feld.checked
        knopf.disabled = !bereit()
      })
      return h('label', { klasse: 'haken', for: `f-${name}` }, feld, h('span', null, u.erklaerungen?.[name] ?? ''))
    }
    // Ist der Code unterwegs, steht die Unterschrift fest: Der Code gilt genau für sie. Ändern heisst neu anfordern.
    const neu = h('button', { type: 'button', klasse: 'textlink' }, t.unterschriftAendern)
    neu.addEventListener('click', () => {
      Object.assign(lage, { striche: [], gesendet: null, meldung: '' })
      zeichneKiste()
    })
    const unterschrift = !vonHand
      ? null
      : lage.gesendet
        ? h(
            'div',
            { klasse: 'feld' },
            h('span', { klasse: 'feldname' }, t.unterschrift),
            h(
              'div',
              { klasse: 'unterschrift-rahmen fest' },
              unterschriftBild({ striche: lage.striche }, t.unterschrift),
            ),
            h('div', { klasse: 'unterschrift-fuss' }, h('span', { klasse: 'leise' }, t.unterschriftFest), neu),
          )
        : h(
            'div',
            { klasse: 'feld' },
            h('span', { klasse: 'feldname' }, t.unterschrift),
            unterschriftFeld(
              { feld: t.unterschriftFeld, hinweis: t.unterschriftHinweis, loeschen: t.unterschriftNeu },
              lage.striche,
              (striche) => {
                lage.striche = striche
                knopf.disabled = !bereit()
              },
            ),
          )
    return karte(
      vonHand ? t.schritt2Hand : t.schritt2,
      null,
      h(
        'form',
        {
          novalidate: true,
          onsubmit: (e) => {
            e.preventDefault()
            if (!bereit()) return
            void waehrend(knopf, async () => {
              const r = await ruf('unterschrift-code', {
                fassung: d.id,
                zustimmung: true,
                berechtigung: true,
                ...(vonHand ? { zeichnung: { striche: lage.striche } } : {}),
              })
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
        unterschrift,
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
    if (ersetzt) teile.push(h('p', { klasse: 'notiz gold', role: 'status' }, h('span', null, t.ersetzt)))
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
    // Haben alle unterschrieben, gibt es den Werkvertrag mit den Unterschriften darin. Auf Papier Unterschriebenes
    // liegt bei uns im Ordner, nicht hier.
    const alle = u?.stand === 'unterzeichnet' && u.unterzeichner?.some((x) => x.weg === 'portal')
    if (alle)
      teile.push(
        karte(
          t.fertigTitel,
          null,
          h(
            'p',
            null,
            u.fuer_halora
              ? fuelle(t.fertigText, { name: u.fuer_halora, firma: ctx.sicht.kontakt?.firma || 'Halora' })
              : t.fertigTextOhne,
          ),
          h(
            'a',
            {
              klasse: 'knopf dunkel voll',
              href: `/api/werkvertrag.pdf?f=${encodeURIComponent(d.id)}`,
              download: 'halora-werkvertrag-unterschrieben.pdf',
            },
            zeichen('datei'),
            t.fertigKnopf,
          ),
        ),
      )
    else teile.push(lesen())
    // Nach der eigenen Unterschrift: was jetzt kommt, in den Worten und mit dem Tag aus unserer Planung.
    if (lage.fertig || ich) teile.splice(teile.length - 1, 0, weiter(ctx))
    // Sobald jemand unterschrieben hat, gibt es den Nachweis. Ob diese Person ihn bekommt, prüft der Server.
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
              download: 'halora-nachweis-unterschrift.pdf',
            },
            zeichen('datei'),
            t.belegKnopf,
          ),
        ),
      )
    if (u?.kann && !lage.fertig) teile.push(erklaeren(), lage.gesendet ? bestaetigen() : null)
    else if (!u || (!ich && u.stand !== 'unterzeichnet' && !lage.fertig))
      teile.push(h('p', { klasse: 'notiz gold' }, d.offen ? t.nurLesen : t.gruende.frist))
    if (u?.unterzeichner?.length) {
      // Unsere Unterschrift kommt mit der letzten Unterschrift der Kundschaft in den Vertrag.
      const letzte =
        u.stand === 'unterzeichnet'
          ? u.unterzeichner
              .map((x) => x.am ?? '')
              .sort()
              .at(-1)
          : null
      const unsName = u.fuer_halora || ausWahl?.vertrag.fuer_halora
      const wir = unsName
        ? h(
            'li',
            null,
            h('div', { klasse: 'zeile-text' }, h('strong', null, unsName), h('small', null, t.fuerUns)),
            letzte ? marke(fuelle(t.am, { tag: tagKurz(letzte) }), 'gut') : marke(t.mitIhnen, 'offen'),
          )
        : null
      const liste = personen(t, u.unterzeichner)
      if (wir) liste.append(wir)
      teile.push(karte(t.personen, null, liste))
    }
    titel.textContent = lage.fertig || u?.stand === 'unterzeichnet' ? t.titelFertig : t.titel
    kiste.replaceChildren(...teile.filter(Boolean))
  }

  zeichneKiste()
  return [titel, zurueck, kiste]
}
