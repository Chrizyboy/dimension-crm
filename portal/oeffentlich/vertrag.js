// Werkvertrag im Portal verbindlich unterschreiben: lesen, zwei Erklärungen anhaken, von Hand unterschreiben,
// Code anfordern, Code eingeben.
// Die Regeln (wer darf, Frist, einmal gültiger Code, genau ein Abschluss) stehen in der Datenbank. Die Seite zeigt
// nur, was die Datenbank sagt, und sperrt jeden Knopf, solange seine Anfrage läuft.

import { ruf } from './api.js'
import { chf, h, karte, marke, tagKurz, zeichen } from './bausteine.js'
import { fuelle } from './texte.js'
import { kontaktLinks } from './kontakt.js'
import { ersteRate, rueckmeldung, wartetAuf } from './start.js'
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
  // Wo die Meldung hingehört: beim Anfordern ('anfordern'), beim Code ('code') oder zuoberst ('').
  ort: '',
  // Hat die Person «Neu unterschreiben» gewählt, holt die Seite den alten Code nicht wieder hervor.
  verworfen: false,
  // Wurde nach dem Neuladen schon einmal zum Code gerollt?
  gezeigt: false,
  fertig: '',
}

/**
 * Was die Person unterschreibt, in drei Zeilen: Werklohn, ihre Auswahl und die Raten. Die Zahlen kommen aus dem
 * Zahlungsplan des Vertrags (oder aus der Auswahl in der Offerte); massgebend bleibt der Werkvertrag selbst.
 */
function ueberblick(ctx, d, ausWahl) {
  const t = ctx.t.vertrag
  // Der Vertrag gehört zu genau einem Vorhaben an diesem Gebäude; sonst zeigt die Seite lieber nichts als das Falsche.
  const vorhaben = (ctx.sicht.vorgaenge ?? []).filter((v) => v.werkvertrag_id && v.objekt_id === d.objekt_id)
  const plan = vorhaben.length === 1 ? (ctx.sicht.zahlungen ?? []).find((z) => z.projekt_id === vorhaben[0].id) : null
  // Der Werklohn steht am Vertrag selbst; der Zahlungsplan kommt dazu, sobald das Projekt besteht.
  const summe = ausWahl?.vertrag?.summe_inkl_rappen ?? plan?.summe_rappen ?? d.werklohn_rappen
  if (!summe) return null
  // Die Raten stehen im Zahlungsplan des Projekts; besteht noch keines, rechnet sie die Datenbank aus dem Vertrag.
  const raten = plan?.raten?.length ? plan.raten : (d.raten ?? [])
  const gewaehlt = ausWahl
    ? (ausWahl.optionen ?? []).filter((o) => (ausWahl.vertrag.auswahl ?? []).includes(o.k)).map((o) => o.name)
    : []
  const zeile = (name, wert) => h('div', null, h('dt', null, name), h('dd', null, wert))
  return h(
    'dl',
    { klasse: 'ueberblick' },
    d.gegenstand ? zeile(t.gegenstand, d.gegenstand) : null,
    zeile(t.werklohn, chf(summe)),
    gewaehlt.length ? zeile(t.gewaehlt, gewaehlt.join(', ')) : null,
    raten.length
      ? zeile(
          t.raten,
          h(
            'ul',
            null,
            raten.map((r) => h('li', null, h('strong', null, chf(r.betrag_rappen)), ` · ${r.text ?? ''}`)),
          ),
        )
      : null,
  )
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
function weiter(ctx, u) {
  const t = ctx.t.vertrag
  const v = (ctx.sicht.vorgaenge ?? []).find((x) => x.satz) ?? null
  // Fehlt noch jemand, gilt der Vertrag noch nicht: Das steht da, mit Namen, statt «Ihr Werkvertrag ist bereit».
  const fehlt = wartetAuf(ctx, u)
  if (fehlt)
    return karte(
      t.weiterTitel,
      { klasse: 'karte weiter' },
      h('p', null, fehlt),
      h(
        'div',
        { klasse: 'zeile-knoepfe' },
        h('a', { klasse: 'knopf', href: '#start' }, zeichen('haus'), t.weiterStart),
      ),
    )
  const offen = [...(ctx.sicht.zahlungen ?? []).flatMap((z) => z.raten ?? []), ...(ctx.sicht.rechnungen ?? [])].some(
    (x) => x.stand === 'offen' || x.stand === 'teilbezahlt',
  )
  return karte(
    t.weiterTitel,
    { klasse: 'karte weiter' },
    h('p', null, v?.satz ?? t.weiterText),
    v ? ersteRate(ctx, v.id) : null,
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
      ort: '',
      verworfen: false,
      gezeigt: false,
      fertig: '',
    })

  const u = d.unterschrift
  // Ist noch ein gültiger Code unterwegs (Seite neu geladen, zur SMS gewechselt, anderes Gerät), geht es beim Code
  // weiter: mit den Erklärungen und der Unterschrift, für die er angefordert wurde.
  const unterwegs = u?.kann ? u.code : null
  if (unterwegs?.offen_bis && !lage.gesendet && !lage.fertig && !lage.verworfen) {
    const rest = Math.ceil((new Date(unterwegs.offen_bis).getTime() - Date.now()) / 60000)
    if (rest > 0)
      Object.assign(lage, {
        zustimmung: true,
        berechtigung: true,
        striche: unterwegs.zeichnung?.striche ?? lage.striche,
        gesendet: { kanal: unterwegs.kanal, an: unterwegs.an, gueltig_min: rest, wieder: true },
      })
  }
  // Der Vertrag aus der Auswahl in der Offerte: Dazu weiss die Sicht, wer für uns unterschreibt.
  const ausWahl = (ctx.sicht.wahl ?? []).find((x) => x.vertrag?.fassung_id === d.id)
  const wahl = ausWahl?.vertrag.moeglich ? ausWahl : null
  const kiste = h('div', { klasse: 'stapel' })
  const titel = h('h1', { klasse: 'seitentitel' }, t.titel)
  /** Die Meldung steht dort, wo die Person gerade hinschaut: beim Knopf, den sie gedrückt hat. */
  const meldung = (ort) =>
    lage.meldung && lage.ort === ort
      ? h(
          'p',
          { klasse: 'notiz ernst', role: 'alert', id: `f-meldung-${ort || 'oben'}`, tabindex: '-1' },
          zeichen('warnung'),
          h('span', null, lage.meldung),
        )
      : null

  /** Sperrt den Knopf, solange die Anfrage läuft: ein Doppelklick löst genau eine Anfrage aus. */
  /** Bringt das Feld (mit der Meldung darunter) ins Bild und setzt den Fokus hinein. */
  const zeige = (ziel) => {
    if (!ziel) return
    ziel.focus?.({ preventScroll: true })
    ziel.closest('form, section')?.scrollIntoView?.({ block: 'center', behavior: 'auto' })
  }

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
      ueberblick(ctx, d, ausWahl),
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
    // Fehlt die Handynummer für den Code, lässt die Seite niemanden erst alles ausfüllen: Sie sagt es gleich.
    if (!lage.gesendet && u.code?.kanal === 'sms' && !u.code.an)
      return karte(
        u.zeichnung === true ? t.schritt2Hand : t.schritt2,
        null,
        h('p', { klasse: 'notiz gold' }, h('span', null, t.gruende.keine_nummer)),
        h('div', { klasse: 'erreichen' }, kontaktLinks(ctx.sicht.kontakt ?? {}, ctx.t.hilfe)),
        h('p', { klasse: 'leise oben' }, t.papierweg),
      )
    // Von Hand unterschrieben wird nur, wenn die Datenbank es verlangt (Schalter der Firma).
    const vonHand = u.zeichnung === true
    const bereit = () => lage.zustimmung && lage.berechtigung && (!vonHand || istUnterschrift(lage.striche))
    // Ist ein Code unterwegs, gibt es auf der Seite nur noch einen Hauptknopf: das Unterschreiben mit dem Code.
    const knopf = h(
      'button',
      { klasse: lage.gesendet ? 'knopf voll' : 'knopf haupt voll', disabled: !bereit() },
      lage.gesendet ? t.anfordernNeu : t.anfordern,
    )
    // Solange der Knopf gesperrt ist, steht darunter, was noch fehlt (auch für Tastatur und Vorlesen).
    const fehlt = h('p', { klasse: 'leise oben', id: 'f-fehlt', 'aria-live': 'polite' })
    const sagFehlt = () => {
      const offen = [
        lage.zustimmung && lage.berechtigung ? '' : t.fehltHaken,
        !vonHand || istUnterschrift(lage.striche) ? '' : t.fehltUnterschrift,
      ].filter(Boolean)
      fehlt.textContent = offen.length ? fuelle(t.fehltNoch, { was: offen.join(t.fehltUnd) }) : ''
      fehlt.hidden = !offen.length
      knopf.disabled = !bereit()
    }
    const haken = (name) => {
      const feld = h('input', { type: 'checkbox', id: `f-${name}`, checked: lage[name] })
      feld.addEventListener('change', () => {
        lage[name] = feld.checked
        sagFehlt()
      })
      return h('label', { klasse: 'haken', for: `f-${name}` }, feld, h('span', null, u.erklaerungen?.[name] ?? ''))
    }
    sagFehlt()
    // Ist der Code unterwegs, steht die Unterschrift fest: Der Code gilt genau für sie. Ändern heisst neu anfordern.
    const neu = h('button', { type: 'button', klasse: 'textlink' }, t.unterschriftAendern)
    neu.addEventListener('click', () => {
      Object.assign(lage, { striche: [], gesendet: null, meldung: '', ort: '', verworfen: true })
      zeichneKiste()
    })
    // Vor dem Anfordern steht da, wohin der Code geht. Fehlt die Handynummer, sagt es die Seite, bevor jemand unterschreibt.
    const wohin = lage.gesendet
      ? null
      : unterwegs?.an
        ? h(
            'p',
            { klasse: 'leise oben' },
            fuelle(unterwegs.kanal === 'sms' ? t.wohinSms : t.wohinMail, { an: unterwegs.an }),
            ' ',
            h('a', { klasse: 'textlink', href: '#hilfe' }, t.wohinFalsch),
          )
        : unterwegs?.kanal === 'sms'
          ? h('p', { klasse: 'notiz gold' }, h('span', null, t.gruende.keine_nummer))
          : null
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
                sagFehlt()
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
              if (r.status === 200) Object.assign(lage, { gesendet: r.daten, meldung: '', ort: '' })
              else Object.assign(lage, { meldung: t.gruende[r.daten.fehler] ?? ctx.fehlerText(r), ort: 'anfordern' })
              zeichneKiste()
              zeige(kiste.querySelector('#f-vcode, #f-meldung-anfordern'))
            })
          },
        },
        haken('zustimmung'),
        haken('berechtigung'),
        unterschrift,
        meldung('anfordern'),
        knopf,
        fehlt,
      ),
      wohin,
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
      // Länger als sechs, damit ein eingefügter Code mit Leerzeichen («228 623») ganz ankommt; gekürzt wird unten.
      maxlength: '12',
      required: true,
      ...(lage.meldung && lage.ort === 'code' ? { 'aria-invalid': 'true', 'aria-describedby': 'f-meldung-code' } : {}),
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
        fuelle(
          g.wieder
            ? g.kanal === 'sms'
              ? t.wiederSms
              : t.wiederMail
            : g.kanal === 'sms'
              ? t.gesendetSms
              : t.gesendetMail,
          { an: g.an ?? '', min: g.gueltig_min ?? 10 },
        ),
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
                  ort: '',
                })
                // Den Stand neu aus der Datenbank holen: Start und Unterlagen zeigen danach dasselbe.
                return ctx.neuLaden()
              }
              if (r.daten.fehler === 'code_weg') {
                // Abgelaufen oder nach zu vielen falschen Eingaben entwertet: Der Schritt mit dem Code ist vorbei.
                Object.assign(lage, { gesendet: null, verworfen: true, meldung: t.gruende.code_weg, ort: 'anfordern' })
                zeichneKiste()
                return zeige(kiste.querySelector('#f-meldung-anfordern'))
              }
              Object.assign(lage, {
                meldung: r.status === 401 ? t.falsch : (t.gruende[r.daten.fehler] ?? ctx.fehlerText(r)),
                ort: 'code',
              })
              zeichneKiste()
              zeige(kiste.querySelector('#f-vcode'))
            })
          },
        },
        h('div', { klasse: 'feld' }, h('label', { for: 'f-vcode' }, t.code), feld),
        meldung('code'),
        knopf,
      ),
    )
  }

  const zeichneKiste = () => {
    const ich = u?.ich === 'unterzeichnet'
    const teile = [meldung('')]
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
    if (lage.fertig || ich) teile.splice(teile.length - 1, 0, weiter(ctx, u))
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
      teile.push(karte(u.stand === 'unterzeichnet' ? t.personenFertig : t.personen, null, liste))
    }
    titel.textContent = lage.fertig || u?.stand === 'unterzeichnet' ? t.titelFertig : t.titel
    kiste.replaceChildren(...teile.filter(Boolean))
  }

  zeichneKiste()
  // Nach dem Neuladen geht es beim Code weiter: einmal dorthin rollen, sobald die Seite steht.
  if (lage.gesendet?.wieder && !lage.gezeigt) {
    lage.gezeigt = true
    setTimeout(() => zeige(kiste.querySelector('#f-vcode')), 0)
  }
  return [titel, zurueck, kiste]
}
