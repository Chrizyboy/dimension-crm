// Was auf dem Beleg steht («Bestätigung zu Ihrem Werkvertrag»), als reine Texte. Getrennt vom Zeichnen, damit sich
// der Wortlaut prüfen lässt, ohne ein PDF zu lesen. Die Tatsachen kommen aus der Datenbank (`portal_beleg`).

/** Eine Person auf dem Beleg, wie die Datenbank sie liefert. */
export interface BelegPerson {
  name: string
  funktion?: string | null
  am?: string | null
  weg?: string | null
  kanal?: string | null
}

/** Die Tatsachen zu einer bestätigten Fassung (Antwort von `portal_beleg`). */
export interface Beleg {
  absender?: string
  sprache?: string
  titel?: string | null
  nummer?: string | null
  fassung?: number | null
  freigegeben_am?: string | null
  sha256?: string | null
  stand?: string
  abgeschlossen_am?: string | null
  unterzeichner?: BelegPerson[]
  erklaerungen?: { zustimmung?: string; berechtigung?: string } | null
}

/** Der Inhalt des Belegs, fertig zum Setzen. */
export interface BelegInhalt {
  titel: string
  einleitung: string
  abschnitte: { titel: string; zeilen: { name?: string; text: string }[] }[]
  schluss: string[]
  absender: string
  dateiname: string
}

const T = {
  de: {
    titel: 'Bestätigung zu Ihrem Werkvertrag',
    alle: 'Dieser Beleg hält fest, wer den Werkvertrag wann bestätigt hat. Alle Personen haben bestätigt. Der Vertrag ist seit dem {tag} abgeschlossen.',
    teil: 'Dieser Beleg hält fest, wer den Werkvertrag wann bestätigt hat. Es fehlt noch die Bestätigung von {wer}. Abgeschlossen ist der Vertrag erst, wenn alle bestätigt haben.',
    dokument: 'Das Dokument',
    vertrag: 'Vertrag',
    nummer: 'Nummer',
    fassung: 'Fassung',
    fassungWert: '{n}, freigegeben am {tag}',
    pruefsumme: 'Prüfsumme (SHA-256)',
    personen: 'Bestätigt von',
    portal: 'am {tag} um {zeit} Uhr im Kundenportal, mit einem Code per {kanal}',
    papier: 'auf Papier unterschrieben, erfasst am {tag}',
    offen: 'noch offen',
    sms: 'SMS',
    mail: 'E-Mail',
    wortlaut: 'Bestätigter Wortlaut',
    funktion: { eigentuemer: 'Eigentümer', miteigentuemer: 'Miteigentümer', partner: 'Partner' } as Record<
      string,
      string
    >,
    schluss: [
      'Massgebend ist der Werkvertrag in der genannten Fassung. Sie finden ihn jederzeit im Kundenportal unter «Unterlagen».',
      'Die Prüfsumme gehört zu genau dieser Datei. Ändert sich darin auch nur ein Zeichen, ändert sich die Prüfsumme.',
    ],
    datei: 'bestaetigung',
    und: ' und ',
  },
  fr: {
    titel: 'Confirmation de votre contrat d’entreprise',
    alle: 'Ce justificatif indique qui a confirmé le contrat d’entreprise et quand. Toutes les personnes ont confirmé. Le contrat est conclu depuis le {tag}.',
    teil: 'Ce justificatif indique qui a confirmé le contrat d’entreprise et quand. Il manque encore la confirmation de {wer}. Le contrat n’est conclu que lorsque toutes les personnes ont confirmé.',
    dokument: 'Le document',
    vertrag: 'Contrat',
    nummer: 'Numéro',
    fassung: 'Version',
    fassungWert: '{n}, validée le {tag}',
    pruefsumme: 'Somme de contrôle (SHA-256)',
    personen: 'Confirmé par',
    portal: 'le {tag} à {zeit} dans l’espace client, avec un code reçu par {kanal}',
    papier: 'signé sur papier, saisi le {tag}',
    offen: 'en attente',
    sms: 'SMS',
    mail: 'e-mail',
    wortlaut: 'Texte confirmé',
    funktion: { eigentuemer: 'propriétaire', miteigentuemer: 'copropriétaire', partner: 'partenaire' } as Record<
      string,
      string
    >,
    schluss: [
      'Le contrat d’entreprise dans la version indiquée fait foi. Vous le trouvez à tout moment dans l’espace client sous « Documents ».',
      'La somme de contrôle correspond exactement à ce fichier. Si un seul caractère change, la somme de contrôle change aussi.',
    ],
    datei: 'confirmation',
    und: ' et ',
  },
}

/** Setzt Werte in einen Text mit {platzhaltern} ein. */
function fuelle(text: string, werte: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => werte[name] ?? '')
}

/** Tag und Uhrzeit in Schweizer Zeit, unabhängig davon, wo der Server steht. Leer, wenn der Wert kein Datum ist. */
export function schweizerZeit(wert: string | null | undefined): { tag: string; zeit: string } {
  const d = wert ? new Date(wert) : null
  if (!d || Number.isNaN(d.getTime())) return { tag: '', zeit: '' }
  const teile = new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const t = (art: string) => teile.find((x) => x.type === art)?.value ?? ''
  return { tag: `${t('day')}.${t('month')}.${t('year')}`, zeit: `${t('hour')}:${t('minute')}` }
}

/**
 * Macht aus den Tatsachen der Datenbank den Inhalt des Belegs in der Sprache der Person.
 * @param b Antwort von `portal_beleg`
 */
export function belegInhalt(b: Beleg): BelegInhalt {
  const fr = b.sprache === 'fr'
  const t = fr ? T.fr : T.de
  const personen = b.unterzeichner ?? []
  const offene = personen.filter((p) => !p.am).map((p) => p.name)
  const einleitung =
    b.stand === 'unterzeichnet'
      ? fuelle(t.alle, { tag: schweizerZeit(b.abgeschlossen_am).tag })
      : fuelle(t.teil, { wer: offene.join(t.und) })

  const dokument: { name?: string; text: string }[] = []
  if (b.titel) dokument.push({ name: t.vertrag, text: b.titel })
  if (b.nummer) dokument.push({ name: t.nummer, text: b.nummer })
  dokument.push({
    name: t.fassung,
    text: fuelle(t.fassungWert, { n: String(b.fassung ?? 1), tag: schweizerZeit(b.freigegeben_am).tag }),
  })
  // In Vierergruppen lässt sich die Prüfsumme vergleichen, ohne die Zeile zu verlieren.
  if (b.sha256) dokument.push({ name: t.pruefsumme, text: (b.sha256.match(/.{1,4}/g) ?? []).join(' ') })

  const zeilen = personen.map((p) => {
    const z = schweizerZeit(p.am)
    const rolle = p.funktion ? t.funktion[p.funktion] : undefined
    const wie = !p.am
      ? t.offen
      : p.weg === 'papier'
        ? fuelle(t.papier, { tag: z.tag })
        : fuelle(t.portal, { tag: z.tag, zeit: z.zeit, kanal: p.kanal === 'mail' ? t.mail : t.sms })
    return { name: rolle ? `${p.name} (${rolle})` : p.name, text: wie }
  })

  const abschnitte = [
    { titel: t.dokument, zeilen: dokument },
    { titel: t.personen, zeilen },
  ]
  const wortlaut = [b.erklaerungen?.zustimmung, b.erklaerungen?.berechtigung].filter((x): x is string => Boolean(x))
  if (wortlaut.length)
    abschnitte.push({ titel: t.wortlaut, zeilen: wortlaut.map((text) => ({ text: fr ? `« ${text} »` : `«${text}»` })) })

  const nummer = (b.nummer ?? '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 30)
  return {
    titel: t.titel,
    einleitung,
    abschnitte,
    schluss: t.schluss,
    absender: b.absender || 'Halora',
    dateiname: `halora-${t.datei}${nummer ? `-${nummer}` : ''}.pdf`,
  }
}
