import { InPapierkorbKnopf } from '@/components/shared/papierkorb/InPapierkorbKnopf'
import { Eye } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { formatDatum } from '@/lib/format'
import { useUi } from '@/stores/ui'
import { useAktion } from '../hooks/useAktion'
import { heute, plusTage, stundenText, zeitpunkt, zuerich } from '../lib/zeit'
import { zeitSchemaFuer } from '../schema'
import { zeitSpeichern } from '../services/zeit'
import type { Posten, Zeit } from '../types'

const PAUSEN = [0, 15, 30, 45, 60] as const

/**
 * Zeit nachtragen oder korrigieren, mit möglichst wenig Klicks: Tag (Heute/Gestern oder Datum), von–bis, Pause und
 * Wofür als Knöpfe, Grund freiwillig. Nachgetragene und geänderte Zeiten vermerkt die Datenbank selbst (sichtbar für
 * die Zeit-Leitung). Zeiten auf Projekte und Service-Fälle korrigiert man in «Baustelle & Rapporte».
 */
export function ZeitDialog({
  personId,
  zeit,
  tag,
  posten,
  onSchliessen,
}: {
  personId: string
  zeit: Zeit | null
  /** Vorgabe für den Tag beim Nachtragen (Klick auf einen Tag in der Woche). */
  tag?: string
  posten: readonly Posten[]
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const { laeuft, aus } = useAktion()
  const jetzt = heute()
  const gestern = plusTage(jetzt, -1)
  const [w, setW] = useState({
    tag: zeit ? zuerich(zeit.start).datum : (tag ?? jetzt),
    von: zeit ? zuerich(zeit.start).zeit : '07:30',
    bis: zeit?.stopp ? zuerich(zeit.stopp).zeit : '17:00',
    pause_min: zeit?.pause_min ?? 30,
    intern: zeit?.intern ?? (posten.some((p) => p.schluessel === 'buero') ? 'buero' : (posten[0]?.schluessel ?? '')),
    notiz: zeit?.notiz ?? '',
  })
  // Uhrzeit beim Öffnen reicht für «nicht in der Zukunft»; die Datenbank prüft beim Speichern genau.
  const [uhrJetzt] = useState(() => zuerich(new Date()).zeit)
  const startGeaendert =
    !zeit ||
    zuerich(zeit.start).datum !== w.tag ||
    zuerich(zeit.start).zeit !== w.von ||
    (zeit.stopp ? zuerich(zeit.stopp).zeit : '') !== w.bis
  const pruefung = zeitSchemaFuer(jetzt, startGeaendert ? uhrJetzt : null).safeParse(w)
  const fehler = pruefung.success
    ? {}
    : Object.fromEntries(pruefung.error.issues.map((i) => [String(i.path[0]), t(i.message)]))
  const dauer = pruefung.success
    ? (Number(w.bis.slice(0, 2)) * 60 +
        Number(w.bis.slice(3)) -
        Number(w.von.slice(0, 2)) * 60 -
        Number(w.von.slice(3)) -
        w.pause_min) /
      60
    : null

  async function speichern() {
    if (!pruefung.success) return
    const ok = await aus(
      () =>
        zeitSpeichern({
          ...(zeit ? { id: zeit.id } : {}),
          person_id: personId,
          start: zeitpunkt(w.tag, w.von),
          stopp: zeitpunkt(w.tag, w.bis),
          pause_min: w.pause_min,
          intern: w.intern,
          notiz: w.notiz.trim() || null,
        }),
      { de: 'Zeit gespeichert', fr: 'Temps enregistré' },
    )
    if (ok) onSchliessen()
  }

  const uhr = (f: 'von' | 'bis') => (
    <Feld id={`zd-${f}`} label={t(`zeit.feld.${f}`)} {...(fehler[f] ? { fehler: fehler[f] } : {})}>
      <Input
        id={`zd-${f}`}
        type="time"
        className="zahlen text-lg"
        value={w[f]}
        onChange={(e) => {
          setW({ ...w, [f]: e.target.value })
        }}
      />
    </Feld>
  )

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t(zeit ? 'zeit.dialog.bearbeiten' : 'zeit.dialog.neu')}
        fuss={
          <>
            {zeit && (
              // Mit Rückfrage und «Rückgängig» wie überall (Prüfung 1.1.2027, TEAM-25).
              <InPapierkorbKnopf
                tabelle="zeiten"
                id={zeit.id}
                name={formatDatum(zuerich(zeit.start).datum)}
                onFertig={onSchliessen}
                className="mr-auto"
              />
            )}
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button onClick={() => void speichern()} laedt={laeuft} disabled={!pruefung.success}>
              {t('allgemein.speichern')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">{t('zeit.feld.tag')}</span>
            <div className="flex flex-wrap items-center gap-2">
              <Filterchips
                einzeln
                beschriftung={t('zeit.feld.tag')}
                gewaehlt={[w.tag]}
                onChange={([v]) => {
                  if (v) setW({ ...w, tag: v })
                }}
                optionen={[
                  { wert: jetzt, text: t('zeit.dialog.heute') },
                  { wert: gestern, text: t('zeit.dialog.gestern') },
                ]}
              />
              <Input
                aria-label={t('zeit.feld.tag')}
                type="date"
                className="h-8 w-40"
                max={jetzt}
                value={w.tag}
                onChange={(e) => {
                  setW({ ...w, tag: e.target.value })
                }}
              />
            </div>
            {fehler['tag'] && (
              <p role="alert" className="text-bad text-xs">
                {fehler['tag']}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {uhr('von')}
            {uhr('bis')}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">{t('zeit.dialog.pause')}</span>
            <Filterchips
              einzeln
              beschriftung={t('zeit.dialog.pause')}
              gewaehlt={[String(w.pause_min)]}
              onChange={([v]) => {
                setW({ ...w, pause_min: Number(v ?? 0) })
              }}
              optionen={PAUSEN.map((m) => ({ wert: String(m), text: t('zeit.dialog.minuten', { min: m }) }))}
            />
            {fehler['pause_min'] && (
              <p role="alert" className="text-bad text-xs">
                {fehler['pause_min']}
              </p>
            )}
          </div>

          {posten.length > 1 && (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{t('zeit.feld.posten')}</span>
              <Filterchips
                einzeln
                beschriftung={t('zeit.feld.posten')}
                gewaehlt={[w.intern]}
                onChange={([v]) => {
                  if (v) setW({ ...w, intern: v })
                }}
                optionen={posten.map((p) => ({ wert: p.schluessel, text: p[sprache] }))}
              />
            </div>
          )}

          <Feld id="zd-notiz" label={t('zeit.dialog.grund')}>
            <Input
              id="zd-notiz"
              placeholder={t('zeit.dialog.grundPlatzhalter')}
              value={w.notiz}
              onChange={(e) => {
                setW({ ...w, notiz: e.target.value })
              }}
            />
          </Feld>

          <div className="bg-muted/50 flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm">
            <span className="text-muted-foreground flex items-center gap-2">
              <Eye className="size-4 shrink-0" aria-hidden />
              {t(zeit ? 'zeit.dialog.sichtbarAendern' : 'zeit.dialog.sichtbar')}
            </span>
            {dauer !== null && (
              <span className="zahlen font-semibold whitespace-nowrap">
                {formatDatum(w.tag).slice(0, 6)} · {stundenText(dauer)} h
              </span>
            )}
          </div>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
