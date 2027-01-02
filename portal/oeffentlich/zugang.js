// Seite «Ihr Zugang»: Sprache wählen, abmelden (auch auf allen Geräten), sehen, wer am Gebäude Zugang hat, und eine
// weitere Person einladen lassen. Eingeladen wird nie von hier aus: Der Wunsch geht als Nachricht an Halora, dort
// prüft ihn ein Mensch und gibt die Einladung frei.

import { ruf } from './api.js'
import { adresse, anrede, dp, h, karte, tagLang, zeichen } from './bausteine.js'
import { fuelle } from './texte.js'

const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
/** Der Satz nach dem Senden eines Wunsches. Er steht einmal oben, bis die Seite neu gezeichnet wird. */
let dank = ''

/** Karte «Ihre Anmeldung» mit Sprache und Abmelden. */
function anmeldung(ctx) {
  const t = ctx.t.zugang
  const z = ctx.sicht.zugang ?? {}
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const waehle = async (sprache) => {
    if (sprache === ctx.sprache) return
    const r = await ruf('sprache', { sprache })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status !== 200) return (meldung.textContent = ctx.fehlerText(r))
    await ctx.neuLaden()
  }
  const ab = async (weg, knopf) => {
    knopf.disabled = true
    const r = await ruf(weg)
    // Einfaches Abmelden gilt hier auch ohne Antwort. «Überall» zählt erst, wenn der Server es bestätigt hat.
    if (weg === 'abmelden' || r.status === 200 || r.status === 401) return ctx.abgemeldet()
    meldung.textContent = ctx.fehlerText(r)
    knopf.disabled = false
  }
  const eins = h('button', { type: 'button', klasse: 'knopf' }, ctx.t.hilfe.abmelden)
  eins.addEventListener('click', () => ab('abmelden', eins))
  const alle = h('button', { type: 'button', klasse: 'knopf' }, t.alle)
  // Zwei Schritte: Der erste Klick fragt nach, erst der zweite meldet überall ab. Die Rückfrage ist kein Fehler
  // (darum nicht in Rot), und daneben steht «Abbrechen», nicht das einfache Abmelden.
  const frage = h('p', { role: 'status' })
  const nein = h('button', { type: 'button', klasse: 'knopf', hidden: true }, t.alleNein)
  let sicher = false
  const stelle = (an) => {
    sicher = an
    alle.textContent = an ? t.alleSicher : t.alle
    frage.textContent = an ? t.alleFrage : ''
    nein.hidden = !an
    eins.hidden = an
  }
  alle.addEventListener('click', () => (sicher ? ab('abmelden-alle', alle) : stelle(true)))
  nein.addEventListener('click', () => {
    stelle(false)
    alle.focus()
  })
  return karte(
    t.anmeldung,
    { id: 'anmeldung' },
    h('p', null, fuelle(ctx.t.hilfe.angemeldet, { name: anrede(ctx.sicht.person, ctx.t.anreden) })),
    z.email ? h('p', { klasse: 'leise' }, fuelle(t.mail, { email: z.email })) : null,
    // Die Sprachwahl erscheint nur, wenn Halora mehr als eine Sprache anbietet.
    ctx.sprachen.length > 1
      ? h(
          'fieldset',
          { klasse: 'wahl' },
          h('legend', null, t.sprache),
          ctx.sprachen.map((s) =>
            h(
              'label',
              null,
              h('input', {
                type: 'radio',
                name: 'z-sprache',
                value: s,
                checked: s === ctx.sprache,
                onchange: () => waehle(s),
              }),
              h('span', { lang: s }, t.sprachen[s]),
            ),
          ),
        )
      : null,
    Number(z.geraete) > 1 ? h('p', null, fuelle(t.geraete, { n: z.geraete })) : null,
    frage,
    meldung,
    h('div', { klasse: 'zeile-knoepfe' }, eins, Number(z.geraete) > 1 ? alle : null, nein),
    h('p', { klasse: 'leise mit-zeichen' }, zeichen('schild'), h('span', null, ctx.t.hilfe.sicher)),
  )
}

/** Formular «Weitere Person einladen» für ein Gebäude. Der Wunsch geht als Nachricht an Halora. */
function einladen(ctx, haus) {
  const t = ctx.t.zugang
  const id = crypto.randomUUID()
  const name = h('input', { id: `z-name-${haus.id}`, type: 'text', autocomplete: 'off', maxlength: 120 })
  const mail = h('input', { id: `z-mail-${haus.id}`, type: 'email', autocomplete: 'off', maxlength: 200 })
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const senden = h('button', { type: 'submit', klasse: 'knopf haupt' }, t.senden)
  let recht = 'lesen'
  const formular = h(
    'form',
    { novalidate: true },
    h('p', { klasse: 'leise' }, t.einladenText),
    h('div', { klasse: 'feld' }, h('label', { for: name.id }, t.name), name),
    h('div', { klasse: 'feld' }, h('label', { for: mail.id }, t.email), mail),
    h(
      'fieldset',
      { klasse: 'wahl' },
      h('legend', null, t.recht),
      ['lesen', 'bestaetigen'].map((r) =>
        h(
          'label',
          null,
          h('input', {
            type: 'radio',
            name: `z-recht-${haus.id}`,
            value: r,
            checked: r === recht,
            onchange: () => (recht = r),
          }),
          h('span', null, t.rechte[r]),
        ),
      ),
    ),
    h('p', { klasse: 'leise' }, t.rechtHilfe),
    meldung,
    senden,
  )
  formular.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (senden.disabled) return
    const wer = name.value.trim()
    const adr = mail.value.trim()
    if (wer.length < 2 || !MAIL.test(adr)) return (meldung.textContent = t.unvollstaendig)
    // Die eigene Adresse oder jemand, der schon Zugang hat: Eine Einladung wäre sinnlos.
    const gleich = (x) =>
      String(x ?? '')
        .trim()
        .toLowerCase() === adr.toLowerCase()
    if (gleich(ctx.sicht.zugang?.email)) return (meldung.textContent = t.eigene)
    if ((ctx.sicht.personen ?? []).some((p) => p.objekt_id === haus.id && gleich(p.email)))
      return (meldung.textContent = t.schonDa)
    // Derselbe Wunsch liegt schon bei Halora und ist noch offen: nicht ein zweites Mal schicken.
    if (
      (ctx.sicht.anliegen ?? []).some(
        (a) =>
          a.ich &&
          a.stand === 'offen' &&
          String(a.text ?? '')
            .toLowerCase()
            .includes(adr.toLowerCase()),
      )
    )
      return (meldung.textContent = t.schonGefragt)
    senden.disabled = true
    meldung.textContent = ''
    const r = await ruf('anliegen', {
      id,
      was: 'nachricht',
      text: fuelle(t.wunsch, { name: wer, email: adr, haus: adresse(haus), recht: t.rechte[recht] }),
      objekt: haus.id,
      fassung: null,
    })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status !== 200) {
      meldung.textContent =
        r.status === 0
          ? ctx.t.anliegen.gruende.verbindung
          : r.status === 429
            ? ctx.t.anliegen.gruende.gebremst
            : ctx.fehlerText(r)
      senden.textContent = t.nochmal
      senden.disabled = false
      return
    }
    const bis = tagLang(r.daten.rueckmeldung_bis, ctx.sprache)
    dank = bis ? fuelle(t.dankBis, { name: wer, tag: bis }) : fuelle(t.dank, { name: wer })
    await ctx.neuLaden()
    // Die Bestätigung steht oben auf der Seite: hinführen, sonst sieht man am Handy nur das zugeklappte Formular.
    const oben = document.getElementById('z-dank')
    oben?.scrollIntoView?.({ block: 'center', behavior: 'auto' })
  })
  return h('details', { klasse: 'mehr' }, h('summary', null, t.einladen), formular)
}

/** Karte «Wer Zugang hat» für ein Gebäude. */
function personen(ctx, haus, mitAdresse) {
  const t = ctx.t.zugang
  const liste = (ctx.sicht.personen ?? []).filter((p) => p.objekt_id === haus.id)
  return karte(
    mitAdresse ? `${t.personen}${dp(ctx.sprache)}${adresse(haus)}` : t.personen,
    { klasse: 'karte personen' },
    h('p', { klasse: 'leise' }, t.personenText),
    h(
      'ul',
      { klasse: 'zeilen' },
      liste.map((p) =>
        h(
          'li',
          null,
          h(
            'div',
            { klasse: 'zeile-text' },
            h('strong', null, p.ich ? `${p.name} (${t.sie})` : p.name),
            h(
              'small',
              null,
              [p.rolle_text, p.unterschreiben ? t.bestaetigt : '', p.angemeldet ? '' : t.wartet]
                .filter(Boolean)
                .join(' · '),
            ),
          ),
        ),
      ),
    ),
    // Einladen lassen und entfernen lassen kann nur, wer am Gebäude auch Verträge unterschreiben darf.
    haus.unterschreiben ? einladen(ctx, haus) : null,
    haus.unterschreiben ? h('p', { klasse: 'leise' }, t.entfernen, ' ', h('a', { href: '#hilfe' }, t.schreiben)) : null,
  )
}

/**
 * Seite «Ihr Zugang».
 * @param {any} ctx
 * @returns {Node[]}
 */
export function zeigeZugang(ctx) {
  const t = ctx.t.zugang
  const haeuser = ctx.sicht.gebaeude ?? []
  const gesagt = dank
  dank = ''
  return [
    h('h1', { klasse: 'seitentitel' }, t.titel),
    h('a', { klasse: 'textlink', href: '#hilfe' }, t.zurueck),
    gesagt ? h('p', { klasse: 'notiz gut', role: 'status', id: 'z-dank' }, gesagt) : null,
    anmeldung(ctx),
    ...haeuser.map((g) => personen(ctx, g, haeuser.length > 1)),
  ].filter(Boolean)
}
