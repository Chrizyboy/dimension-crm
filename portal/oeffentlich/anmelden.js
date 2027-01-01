// Anmeldung ohne Passwort: E-Mail eingeben, Code aus der E-Mail eingeben. Ob es die Adresse gibt, verrät die Seite
// nie: Die Antwort ist immer dieselbe.

import { ruf } from './api.js'
import { h } from './bausteine.js'
import { holeKontakt, kontaktLinks } from './kontakt.js'
import { fuelle } from './texte.js'

const MERK = 'mh_anmelden'
/** Ab so vielen Codes in dieser Sitzung sagt die Seite, dass nur der neuste gilt und wie es sonst weitergeht. */
const VIELE_CODES = 3

/** Adresse, für die gerade ein Code unterwegs ist: So steht nach dem Wechsel in die Mail-App das Code-Feld wieder da. */
function gemerkt() {
  try {
    const e = JSON.parse(sessionStorage.getItem(MERK) ?? 'null')
    return e && typeof e.email === 'string' ? e : null
  } catch {
    return null
  }
}

/** Adresse merken oder (ohne Wert) vergessen. Ohne Speicher gilt sie nur bis zum Neuladen. */
function merke(email, codes = 0) {
  try {
    if (email) sessionStorage.setItem(MERK, JSON.stringify({ email, codes }))
    else sessionStorage.removeItem(MERK)
  } catch {
    // Privater Modus ohne Speicher: kein Fehler für die Kundin.
  }
}

const alt = gemerkt()
/** Was die Person schon eingegeben hat. Bleibt beim Neuzeichnen (Sprachwechsel) und beim Neuladen erhalten. */
/** Falsche Eingaben zum aktuellen Code. Ein neuer Code beginnt wieder bei null. */
let falsch = 0
const lage = {
  schritt: alt ? 'code' : 'email',
  email: alt?.email ?? '',
  meldung: '',
  ton: '',
  codes: Number(alt?.codes) || 0,
}

/**
 * Seite «Anmelden».
 * @param {any} ctx Rahmen (Texte, Sprache, neuLaden)
 * @param {string} hinweis Satz von aussen, z. B. «Bitte melden Sie sich neu an.»
 * @returns {Node[]}
 */
export function zeigeAnmelden(ctx, hinweis) {
  const t = ctx.t.anmelden
  const kiste = h('section', { klasse: 'karte schmal', 'aria-labelledby': 'anmelden-titel' })

  const zeichneKiste = () => {
    const meldung = lage.meldung || hinweis
    const kopf = [
      h('h1', { id: 'anmelden-titel', klasse: 'seitentitel' }, t.kopf),
      meldung
        ? h('p', { klasse: `notiz ${lage.meldung ? lage.ton : 'gold'}`, role: 'status', id: 'f-meldung' }, meldung)
        : null,
    ]
    kiste.replaceChildren(...kopf.filter(Boolean), lage.schritt === 'email' ? emailForm() : codeForm())
    kiste.append(
      h('p', { klasse: 'leise oben' }, t.hinweis),
      erreichen(),
      // Der Umschalter erscheint nur, wenn Halora mehr als eine Sprache anbietet.
      ctx.sprachen.length > 1
        ? h(
            'button',
            {
              type: 'button',
              klasse: 'textlink',
              lang: ctx.sprache === 'fr' ? 'de' : 'fr',
              onclick: () => ctx.setzeSprache(ctx.sprache === 'fr' ? 'de' : 'fr'),
            },
            t.sprache,
          )
        : '',
    )
  }

  /** Telefon und E-Mail von Halora. Der Platz steht sofort da, die Angaben füllen ihn, sobald sie geladen sind. */
  const erreichen = () => {
    const platz = h('div', { klasse: 'erreichen' })
    void holeKontakt(ctx.sprache).then((k) => {
      const links = kontaktLinks(k, ctx.t.hilfe)
      if (links.length) platz.replaceChildren(h('p', { klasse: 'leise' }, t.erreichen), ...links)
    })
    return platz
  }

  /** Sperrt den Knopf, solange die Anfrage läuft: ein Doppelklick löst nur eine Anfrage aus. */
  const waehrend = async (knopf, arbeit) => {
    knopf.disabled = true
    try {
      await arbeit()
    } finally {
      knopf.disabled = false
    }
  }

  const sendeCode = async () => {
    const r = await ruf('code', { email: lage.email })
    if (r.status === 200) {
      lage.codes += 1
      merke(lage.email, lage.codes)
      // Ob es die Adresse gibt und ob gebremst wird, verrät der Server nie. Wer mehrmals anfordert, bekommt
      // deshalb hier den Satz, der in beiden Fällen stimmt.
      falsch = 0
      const viele = lage.codes >= VIELE_CODES
      Object.assign(lage, { schritt: 'code', meldung: viele ? t.viele : t.gesendet, ton: viele ? 'gold' : 'gut' })
    } else Object.assign(lage, { meldung: r.status === 502 ? t.versand : ctx.fehlerText(r), ton: 'ernst' })
  }

  const emailForm = () => {
    const feld = h('input', {
      type: 'email',
      id: 'f-email',
      name: 'email',
      autocomplete: 'email',
      inputmode: 'email',
      required: true,
      value: lage.email,
      // Eine Fehlermeldung gehört für Vorlese-Programme zum Feld.
      'aria-invalid': lage.ton === 'ernst' ? 'true' : null,
      'aria-describedby': lage.meldung ? 'f-meldung' : null,
    })
    const knopf = h('button', { klasse: 'knopf haupt voll' }, t.senden)
    return h(
      'form',
      {
        novalidate: true,
        onsubmit: (e) => {
          e.preventDefault()
          lage.email = feld.value.trim()
          if (!/^\S+@\S+\.\S+$/.test(lage.email)) {
            Object.assign(lage, { meldung: lage.email ? t.ungueltig : t.leer, ton: 'ernst' })
            zeichneKiste()
            return kiste.querySelector('input')?.focus()
          }
          lage.codes = 0
          void waehrend(knopf, sendeCode).then(() => {
            zeichneKiste()
            kiste.querySelector('input')?.focus()
          })
        },
      },
      h('p', null, t.text),
      h('div', { klasse: 'feld' }, h('label', { for: 'f-email' }, t.email), feld),
      knopf,
    )
  }

  const codeForm = () => {
    const feld = h('input', {
      type: 'text',
      id: 'f-code',
      name: 'code',
      autocomplete: 'one-time-code',
      inputmode: 'numeric',
      // Keine Längengrenze am Feld: Wer «516 916» aus der E-Mail einfügt, soll alle sechs Ziffern behalten.
      pattern: '[0-9 ]*',
      required: true,
      'aria-invalid': lage.ton === 'ernst' ? 'true' : null,
      'aria-describedby': lage.meldung ? 'f-meldung' : null,
    })
    const knopf = h('button', { klasse: 'knopf haupt voll', disabled: true }, t.los)
    feld.addEventListener('input', () => {
      feld.value = feld.value.replace(/\D/g, '').slice(0, 6)
      knopf.disabled = feld.value.length !== 6
    })
    return h(
      'form',
      {
        novalidate: true,
        onsubmit: (e) => {
          e.preventDefault()
          if (feld.value.length !== 6) return
          void waehrend(knopf, async () => {
            const r = await ruf('anmelden', { email: lage.email, code: feld.value })
            if (r.status === 200) {
              merke('')
              Object.assign(lage, { schritt: 'email', email: '', meldung: '', ton: '', codes: 0 })
              // Die Adresse bleibt, wie sie ist: Wer «#rechnungen» aufgerufen hat, landet nach der Anmeldung dort.
              await ctx.neuLaden()
              return
            }
            // Nach fünf falschen Eingaben gilt der Code nicht mehr (Regel der Datenbank). Das sagt die Seite, statt
            // weiter «stimmt nicht» zu melden.
            if (r.status === 401) falsch++
            const text = r.status !== 401 ? ctx.fehlerText(r) : falsch >= 5 ? t.verbraucht : t.falsch
            Object.assign(lage, { meldung: text, ton: 'ernst' })
            zeichneKiste()
            kiste.querySelector('input')?.focus()
          })
        },
      },
      h('p', { klasse: 'leise' }, fuelle(t.an, { email: lage.email })),
      h('div', { klasse: 'feld' }, h('label', { for: 'f-code' }, t.code), feld),
      knopf,
      h(
        'div',
        { klasse: 'nebenwege' },
        h(
          'button',
          {
            type: 'button',
            klasse: 'textlink',
            // Nach dem neuen Code steht der Cursor wieder im Feld: Die Person tippt gleich weiter.
            onclick: (e) =>
              void waehrend(e.currentTarget, sendeCode).then(() => {
                zeichneKiste()
                kiste.querySelector('#f-code')?.focus()
              }),
          },
          t.neu,
        ),
        h(
          'button',
          {
            type: 'button',
            klasse: 'textlink',
            onclick: () => {
              merke('')
              Object.assign(lage, { schritt: 'email', meldung: '', ton: '', codes: 0 })
              zeichneKiste()
            },
          },
          t.andere,
        ),
      ),
    )
  }

  zeichneKiste()
  return [kiste]
}
