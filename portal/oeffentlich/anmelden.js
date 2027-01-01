// Anmeldung ohne Passwort: E-Mail eingeben, Code aus der E-Mail eingeben. Ob es die Adresse gibt, verrät die Seite
// nie: Die Antwort ist immer dieselbe.

import { ruf } from './api.js'
import { h } from './bausteine.js'
import { holeKontakt, kontaktLinks } from './kontakt.js'

/** Was die Person schon eingegeben hat. Bleibt beim Neuzeichnen (Sprachwechsel) erhalten. */
const lage = { schritt: 'email', email: '', meldung: '', ton: '' }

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
      meldung ? h('p', { klasse: `notiz ${lage.meldung ? lage.ton : 'gold'}`, role: 'status' }, meldung) : null,
    ]
    kiste.replaceChildren(...kopf.filter(Boolean), lage.schritt === 'email' ? emailForm() : codeForm())
    kiste.append(
      h('p', { klasse: 'leise oben' }, t.hinweis),
      erreichen(),
      h(
        'button',
        {
          type: 'button',
          klasse: 'textlink',
          lang: ctx.sprache === 'fr' ? 'de' : 'fr',
          onclick: () => ctx.setzeSprache(ctx.sprache === 'fr' ? 'de' : 'fr'),
        },
        t.sprache,
      ),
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
    if (r.status === 200) Object.assign(lage, { schritt: 'code', meldung: t.gesendet, ton: 'gut' })
    else Object.assign(lage, { meldung: r.status === 502 ? t.versand : ctx.fehlerText(r), ton: 'ernst' })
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
    })
    const knopf = h('button', { klasse: 'knopf haupt voll' }, t.senden)
    return h(
      'form',
      {
        novalidate: true,
        onsubmit: (e) => {
          e.preventDefault()
          lage.email = feld.value.trim()
          if (!/^\S+@\S+\.\S+$/.test(lage.email)) return feld.focus()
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
      maxlength: '6',
      pattern: '[0-9]{6}',
      required: true,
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
              Object.assign(lage, { schritt: 'email', email: '', meldung: '', ton: '' })
              location.hash = '#start'
              await ctx.neuLaden()
              return
            }
            Object.assign(lage, { meldung: r.status === 401 ? t.falsch : ctx.fehlerText(r), ton: 'ernst' })
            zeichneKiste()
            kiste.querySelector('input')?.focus()
          })
        },
      },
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
            onclick: (e) => void waehrend(e.currentTarget, sendeCode).then(zeichneKiste),
          },
          t.neu,
        ),
        h(
          'button',
          {
            type: 'button',
            klasse: 'textlink',
            onclick: () => (Object.assign(lage, { schritt: 'email', meldung: '', ton: '' }), zeichneKiste()),
          },
          t.andere,
        ),
      ),
    )
  }

  zeichneKiste()
  return [kiste]
}
