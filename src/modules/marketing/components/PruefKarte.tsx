import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { formatDatumZeit, formatChf, parseChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { monatsVerlauf, werbeVorschlag, zielwertVorschlag, zurKampagne } from '../lib/werbung'
import { speichereWerbeKampagne, werbungEntscheiden } from '../services/werbung'
import {
  WERBE_ENTSCHEIDE,
  type WerbeEntscheid,
  type WerbeEntscheidZeile,
  type Werbeanfrage,
  type WerbeKampagne,
  type Werbekosten,
} from '../types'
import { WerbeVerlauf } from './WerbeVerlauf'
import { chf, jeFranken } from '../lib/werbeFormat'

const monatName = (iso: string, sprache: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(sprache === 'fr' ? 'fr-CH' : 'de-CH', {
    month: 'long',
    year: 'numeric',
  })

/** Eine Kampagne in der Monatsprüfung: Zahlen, Zielwert, Vorschlag, Entscheid mit Grund, Verlauf. */
export function PruefKarte({
  kampagne: k,
  monat,
  naechster,
  anfragen,
  kosten,
  entscheide,
}: {
  kampagne: WerbeKampagne
  monat: string
  naechster: number
  anfragen: Werbeanfrage[]
  kosten: Werbekosten[]
  entscheide: WerbeEntscheidZeile[]
}) {
  const { t, i18n } = useTranslation()
  const { laeuft, aus } = useAktion()
  const verlauf = monatsVerlauf(k, anfragen, kosten)
  const m = verlauf.find((x) => x.monat === monat)
  const vorher = entscheide.find((e) => e.monat < monat)?.entscheid ?? null
  const v = werbeVorschlag(k, m, naechster, vorher)
  const gespeichert = entscheide.find((e) => e.monat === monat)
  const ziel = zielwertVorschlag(anfragen.filter(zurKampagne(k)))
  const [entscheid, setEntscheid] = useState<WerbeEntscheid>(gespeichert?.entscheid ?? v.art)
  const [budget, setBudget] = useState(formatChf(gespeichert?.budget_neu_rappen ?? v.budget))
  const [grund, setGrund] = useState(gespeichert?.grund ?? '')
  const [aendern, setAendern] = useState(!gespeichert)
  const vorschlagText = t(`werbekontrolle.vorschlag.${v.grund}`, {
    von: chf(v.von ?? null),
    bis: chf(v.bis ?? null),
  })
  const sommer = k.bereich === 'waermepumpe' && naechster >= 5 && naechster <= 8
  const id = `pruefung-${k.id}`

  return (
    <section className="flex flex-col gap-3 rounded-xl border px-4 py-3" aria-labelledby={`${id}-titel`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`${id}-titel`} className="font-semibold">
          {k.name} <span className="text-muted-foreground font-normal">· {t(`werbekontrolle.status.${k.status}`)}</span>
        </h3>
        <span className="zahlen text-sm">
          {t('werbekontrolle.pruefung.budgetHeute', { betrag: chf(k.tagesbudget_rappen) })}
          {' · '}
          {k.zielwert_rappen
            ? t('werbekontrolle.pruefung.ziel', { betrag: chf(k.zielwert_rappen) })
            : t('werbekontrolle.pruefung.ohneZiel')}
        </span>
      </div>
      <p className="text-sm">
        <span className="text-muted-foreground">{monatName(monat, i18n.language)}: </span>
        {m
          ? t('werbekontrolle.pruefung.zahlen', {
              kosten: chf(m.kosten_rappen),
              anfragen: m.anfragen,
              kpa: chf(m.kosten_je_anfrage),
              offerten: m.offerten,
              auftraege: m.auftraege,
              dbjf: jeFranken(m.db_je_franken),
            })
          : t('werbekontrolle.pruefung.ohneZahlen')}
      </p>
      {ziel !== null && ziel !== k.zielwert_rappen && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          {t('werbekontrolle.pruefung.zielVorschlag', { betrag: chf(ziel) })}
          <Button
            size="sm"
            variant="secondary"
            disabled={laeuft}
            onClick={() => void aus(() => speichereWerbeKampagne({ ...k, zielwert_rappen: ziel }))}
          >
            {t('werbekontrolle.pruefung.zielUebernehmen')}
          </Button>
        </p>
      )}
      <p className="text-sm">
        <Badge ton="info">{t(`werbekontrolle.entscheid.${v.art}`)}</Badge> {vorschlagText}
        {sommer && <span className="text-muted-foreground"> {t('werbekontrolle.pruefung.sommer')}</span>}
      </p>
      {gespeichert && !aendern ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Badge ton="ok">{t(`werbekontrolle.entscheid.${gespeichert.entscheid}`)}</Badge>
          {t('werbekontrolle.pruefung.entschieden', {
            alt: chf(gespeichert.budget_alt_rappen),
            neu: chf(gespeichert.budget_neu_rappen),
            wer: gespeichert.von_name ?? '–',
            wann: formatDatumZeit(gespeichert.entschieden_am),
          })}
          <span className="text-muted-foreground">«{gespeichert.grund}»</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setAendern(true)
            }}
          >
            {t('werbekontrolle.pruefung.aendern')}
          </Button>
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-[12rem_10rem_1fr_auto] sm:items-end">
          <Feld id={`${id}-entscheid`} label={t('werbekontrolle.pruefung.entscheid')}>
            <Auswahl
              id={`${id}-entscheid`}
              optionen={WERBE_ENTSCHEIDE.map((e) => ({ wert: e, text: t(`werbekontrolle.entscheid.${e}`) }))}
              value={entscheid}
              onValueChange={(w) => {
                setEntscheid(w as WerbeEntscheid)
              }}
            />
          </Feld>
          <Feld id={`${id}-budget`} label={t('werbekontrolle.pruefung.budgetNeu')}>
            <Input
              id={`${id}-budget`}
              inputMode="decimal"
              value={budget}
              onChange={(e) => {
                setBudget(e.target.value)
              }}
            />
          </Feld>
          <Feld id={`${id}-grund`} label={t('werbekontrolle.pruefung.grund')} pflicht>
            <Input
              id={`${id}-grund`}
              value={grund}
              onChange={(e) => {
                setGrund(e.target.value)
              }}
            />
          </Feld>
          <Button
            disabled={!grund.trim() || parseChf(budget) === null}
            laedt={laeuft}
            onClick={() =>
              void aus(
                () =>
                  werbungEntscheiden({
                    kampagne: k.id,
                    monat,
                    budget: parseChf(budget) ?? 0,
                    entscheid,
                    vorschlag: `${t(`werbekontrolle.entscheid.${v.art}`)}: ${vorschlagText}`,
                    grund,
                    zahlen: m
                      ? {
                          kosten_rappen: m.kosten_rappen,
                          anfragen: m.anfragen,
                          kosten_je_anfrage: m.kosten_je_anfrage,
                          db_je_franken: m.db_je_franken,
                        }
                      : {},
                  }).then(() => {
                    setAendern(false)
                  }),
                {
                  de: 'Entscheid gespeichert. Budget jetzt in Google Ads eintragen.',
                  fr: 'Décision enregistrée. Reporter le budget dans Google Ads.',
                },
              )
            }
          >
            {t('werbekontrolle.pruefung.speichern')}
          </Button>
        </div>
      )}
      <WerbeVerlauf verlauf={verlauf} entscheide={entscheide} />
    </section>
  )
}
