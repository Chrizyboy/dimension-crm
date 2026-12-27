import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input, Textarea } from '@/components/ui/input'
import { formatChf, parseChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { useWerbeEinstellung } from '../hooks/useWerbung'
import { speichereWerbeKampagne, werbeKampagnePapierkorb } from '../services/werbung'
import type { WerbeKampagne } from '../types'

const STATUS = ['geplant', 'laeuft', 'pausiert', 'beendet'] as const

/**
 * Kampagne anlegen oder ändern. Das Tagesbudget ist nur bei «geplant» frei; danach ändert es die Monatsprüfung mit
 * Grund, damit jede Änderung im Protokoll steht.
 */
export function WerbeKampagneDialog({
  kampagne: k,
  onSchliessen,
}: {
  kampagne: WerbeKampagne | null
  onSchliessen: () => void
}) {
  const { t, i18n } = useTranslation()
  const { laeuft, aus } = useAktion()
  const e = useWerbeEinstellung().data
  const sprache = i18n.language === 'fr' ? 'fr' : 'de'
  const [name, setName] = useState(k?.name ?? '')
  const [kanal, setKanal] = useState(k?.kanal ?? 'google-ads')
  const [bereich, setBereich] = useState(k?.bereich ?? e?.bereiche[0]?.id ?? 'solar')
  const [status, setStatus] = useState<WerbeKampagne['status']>(k?.status ?? 'geplant')
  const [externId, setExternId] = useState(k?.extern_id ?? '')
  const [budget, setBudget] = useState(formatChf(k?.tagesbudget_rappen ?? 0))
  const [ziel, setZiel] = useState(k?.zielwert_rappen ? formatChf(k.zielwert_rappen) : '')
  const [saison, setSaison] = useState(k?.saison_monate.join(', ') ?? '')
  const [start, setStart] = useState(k?.start_ab ?? '')
  const [notiz, setNotiz] = useState(k?.notiz ?? '')
  const budgetFrei = !k || k.status === 'geplant'
  const monate = saison
    .split(/[\s,]+/)
    .map(Number)
    .filter((m) => m >= 1 && m <= 12)

  const speichern = () =>
    aus(() =>
      speichereWerbeKampagne({
        ...(k ? { id: k.id } : {}),
        name,
        kanal,
        bereich,
        status,
        extern_id: externId || null,
        ...(budgetFrei ? { tagesbudget_rappen: parseChf(budget) ?? 0 } : {}),
        zielwert_rappen: parseChf(ziel) || null,
        saison_monate: monate,
        start_ab: start || null,
        notiz: notiz || null,
      }),
    ).then(onSchliessen)

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={k ? k.name : t('werbekontrolle.kampagnen.neu')}
        fuss={
          <div className="flex w-full justify-between gap-2">
            {k ? (
              <Button
                variant="ghost"
                disabled={laeuft}
                onClick={() => void aus(() => werbeKampagnePapierkorb(k.id)).then(onSchliessen)}
              >
                {t('werbekontrolle.kampagnen.papierkorb')}
              </Button>
            ) : (
              <span />
            )}
            <Button disabled={!name.trim()} laedt={laeuft} onClick={() => void speichern()}>
              {t('allgemein.speichern')}
            </Button>
          </div>
        }
      >
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
          <Feld id="wk-name" label={t('werbekontrolle.feld.name')} pflicht className="sm:col-span-2">
            <Input
              id="wk-name"
              value={name}
              onChange={(x) => {
                setName(x.target.value)
              }}
            />
          </Feld>
          <Feld id="wk-kanal" label={t('werbekontrolle.feld.kanal')}>
            <Auswahl
              id="wk-kanal"
              value={kanal}
              onValueChange={setKanal}
              optionen={(e?.kanaele ?? []).map((x) => ({ wert: x.id, text: x[sprache] }))}
            />
          </Feld>
          <Feld id="wk-bereich" label={t('werbekontrolle.feld.bereich')}>
            <Auswahl
              id="wk-bereich"
              value={bereich}
              onValueChange={setBereich}
              optionen={(e?.bereiche ?? []).map((x) => ({ wert: x.id, text: x[sprache] }))}
            />
          </Feld>
          <Feld id="wk-status" label={t('werbekontrolle.feld.status')} hinweis={t('werbekontrolle.feld.statusHinweis')}>
            <Auswahl
              id="wk-status"
              value={status}
              onValueChange={(w) => {
                setStatus(w as WerbeKampagne['status'])
              }}
              optionen={STATUS.map((s) => ({ wert: s, text: t(`werbekontrolle.status.${s}`) }))}
            />
          </Feld>
          <Feld
            id="wk-extern"
            label={t('werbekontrolle.feld.externId')}
            hinweis={t('werbekontrolle.feld.externHinweis')}
          >
            <Input
              id="wk-extern"
              value={externId}
              onChange={(x) => {
                setExternId(x.target.value)
              }}
            />
          </Feld>
          <Feld
            id="wk-budget"
            label={t('werbekontrolle.feld.budget')}
            {...(budgetFrei ? {} : { hinweis: t('werbekontrolle.feld.budgetHinweis') })}
          >
            <Input
              id="wk-budget"
              inputMode="decimal"
              disabled={!budgetFrei}
              value={budget}
              onChange={(x) => {
                setBudget(x.target.value)
              }}
            />
          </Feld>
          <Feld id="wk-ziel" label={t('werbekontrolle.feld.ziel')} hinweis={t('werbekontrolle.feld.zielHinweis')}>
            <Input
              id="wk-ziel"
              inputMode="decimal"
              value={ziel}
              onChange={(x) => {
                setZiel(x.target.value)
              }}
            />
          </Feld>
          <Feld id="wk-saison" label={t('werbekontrolle.feld.saison')} hinweis={t('werbekontrolle.feld.saisonHinweis')}>
            <Input
              id="wk-saison"
              value={saison}
              onChange={(x) => {
                setSaison(x.target.value)
              }}
            />
          </Feld>
          <Feld id="wk-start" label={t('werbekontrolle.feld.start')}>
            <Input
              id="wk-start"
              type="date"
              value={start}
              onChange={(x) => {
                setStart(x.target.value)
              }}
            />
          </Feld>
          <Feld id="wk-notiz" label={t('werbekontrolle.feld.notiz')} className="sm:col-span-2">
            <Textarea
              id="wk-notiz"
              rows={2}
              value={notiz}
              onChange={(x) => {
                setNotiz(x.target.value)
              }}
            />
          </Feld>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
