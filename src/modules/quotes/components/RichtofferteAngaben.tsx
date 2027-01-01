import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AkteAbschnitt } from '@/components/shared/AkteAbschnitt'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/schalter'
import { formatChf, parseChf } from '@/lib/format'
import type { RoEingabe } from '../lib/richtofferte'

/** Zahl aus einem Feld; leer = null (dann rechnet Dimension Work selbst). */
const zahl = (s: string) =>
  s.trim() === '' ? null : Math.max(0, Number(s.replace(/['’\s]/g, '').replace(',', '.')) || 0)

/** Eingaben der Richtofferte: vorausgefüllt aus Lead und sonnendach.ch, alles änderbar. */
export function RichtofferteAngaben({
  e,
  setze,
  vorschlagModule,
  vorschlagSpeicher,
  unabhaengigkeit,
  setzeUnabhaengigkeit,
  terminAb,
  setzeTerminAb,
  terminVorschlag,
}: {
  e: RoEingabe
  setze: (teil: Partial<RoEingabe>) => void
  vorschlagModule: number
  vorschlagSpeicher: number
  unabhaengigkeit: string
  setzeUnabhaengigkeit: (s: string) => void
  terminAb: string
  setzeTerminAb: (s: string) => void
  /** Erster freier Termin aus dem Kalender (Chris/Loris), solange Andy das Datum nicht selbst ändert. */
  terminVorschlag: { beginn: string; name: string } | null
}) {
  const { t } = useTranslation()
  const k = (x: string) => t(`offerten.ro.feld.${x}`)
  const frei = (v: { beginn: string; name: string }) =>
    t('offerten.ro.feld.terminFrei', {
      name: v.name,
      zeit: new Date(v.beginn).toLocaleTimeString('de-CH', {
        timeZone: 'Europe/Zurich',
        hour: '2-digit',
        minute: '2-digit',
      }),
    })
  const haken = (feld: keyof RoEingabe, text: string) => (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox
        checked={Boolean(e[feld])}
        onCheckedChange={(an) => {
          setze({ [feld]: an === true })
        }}
      />
      {text}
    </label>
  )

  return (
    <AkteAbschnitt titel={k('titel')}>
      <div className="flex flex-wrap gap-x-5 gap-y-2 pb-3">
        {haken('solar', k('solar'))}
        {haken('speicher', k('speicher'))}
        {haken('ladestation', k('ladestation'))}
        {haken('klima', k('klima'))}
        {haken('ziegeldach', k('ziegeldach'))}
        {haken('waermepumpe', k('waermepumpe'))}
        {haken('varianten', k('varianten'))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Feld id="ro-system" label={k('system')}>
          <Auswahl
            id="ro-system"
            value={e.system}
            onValueChange={(v) => {
              setze({ system: v === 'indach' ? 'indach' : 'aufdach' })
            }}
            optionen={[
              { wert: 'aufdach', text: k('aufdach') },
              { wert: 'indach', text: k('indach') },
            ]}
          />
        </Feld>
        <Feld id="ro-gebaeude" label={k('gebaeude')}>
          <Auswahl
            id="ro-gebaeude"
            value={e.gebaeude}
            onValueChange={(v) => {
              setze({ gebaeude: v === 'mfh' ? 'mfh' : v === 'gewerbe' ? 'gewerbe' : 'efh' })
            }}
            optionen={(['efh', 'mfh', 'gewerbe'] as const).map((w) => ({ wert: w, text: k(w) }))}
          />
        </Feld>
        <Feld id="ro-flaeche" label={k('flaeche')} hinweis={k('flaecheHinweis')}>
          <Input
            id="ro-flaeche"
            inputMode="decimal"
            value={e.flaecheM2 ?? ''}
            onChange={(ev) => {
              setze({ flaecheM2: zahl(ev.target.value) })
            }}
          />
        </Feld>
        <Feld id="ro-ertrag" label={k('ertrag')}>
          <Input
            id="ro-ertrag"
            inputMode="numeric"
            value={e.ertragKwh ?? ''}
            onChange={(ev) => {
              setze({ ertragKwh: zahl(ev.target.value) })
            }}
          />
        </Feld>
        <Feld id="ro-verbrauch" label={k('verbrauch')}>
          <Input
            id="ro-verbrauch"
            inputMode="numeric"
            value={e.verbrauchKwh ?? ''}
            onChange={(ev) => {
              setze({ verbrauchKwh: zahl(ev.target.value) })
            }}
          />
        </Feld>
        <Feld id="ro-module" label={k('module')}>
          <Input
            id="ro-module"
            inputMode="numeric"
            placeholder={String(vorschlagModule)}
            value={e.module ?? ''}
            disabled={!e.solar}
            onChange={(ev) => {
              setze({ module: zahl(ev.target.value) })
            }}
          />
        </Feld>
        <Feld id="ro-speicher" label={k('speicherModule')}>
          <Input
            id="ro-speicher"
            inputMode="numeric"
            placeholder={String(vorschlagSpeicher)}
            value={e.speicherModule ?? ''}
            disabled={!e.speicher}
            onChange={(ev) => {
              setze({ speicherModule: zahl(ev.target.value) })
            }}
          />
        </Feld>
        <Feld id="ro-meter" label={k('meter')}>
          <Input
            id="ro-meter"
            inputMode="numeric"
            value={e.ladestationMeter}
            disabled={!e.ladestation}
            onChange={(ev) => {
              setze({ ladestationMeter: zahl(ev.target.value) ?? 0 })
            }}
          />
        </Feld>
        <Feld id="ro-wp" label={k('wp')}>
          <Auswahl
            id="ro-wp"
            value={e.wp}
            onValueChange={(v) => {
              setze({ wp: v === 'luft' || v === 'sonde' ? v : 'keine' })
            }}
            optionen={(['keine', 'luft', 'sonde'] as const).map((w) => ({ wert: w, text: k(`wp_${w}`) }))}
          />
        </Feld>
        <Feld id="ro-dach" label={k('dach')}>
          <Auswahl
            id="ro-dach"
            value={e.dach}
            onValueChange={(v) => {
              setze({ dach: v === 'eindeckung' || v === 'daemmung' ? v : 'keine' })
            }}
            optionen={(['keine', 'eindeckung', 'daemmung'] as const).map((w) => ({ wert: w, text: k(`dach_${w}`) }))}
          />
        </Feld>
        <Feld id="ro-dachm2" label={k('dachM2')}>
          <Input
            id="ro-dachm2"
            inputMode="decimal"
            placeholder={e.flaecheM2 ? String(Math.round(e.flaecheM2)) : ''}
            value={e.dachM2 ?? ''}
            disabled={e.dach === 'keine'}
            onChange={(ev) => {
              setze({ dachM2: zahl(ev.target.value) })
            }}
          />
        </Feld>
        <Feld id="ro-unabh" label={k('unabhaengigkeit')} hinweis={k('unabhaengigkeitHinweis')}>
          <Input
            id="ro-unabh"
            placeholder="~30–35 %"
            value={unabhaengigkeit}
            onChange={(ev) => {
              setzeUnabhaengigkeit(ev.target.value)
            }}
          />
        </Feld>
        <Feld id="ro-termin" label={k('terminAb')} {...(terminVorschlag ? { hinweis: frei(terminVorschlag) } : {})}>
          <Input
            id="ro-termin"
            type="date"
            value={terminAb}
            onChange={(ev) => {
              setzeTerminAb(ev.target.value)
            }}
          />
        </Feld>
      </div>

      <h3 className="pt-4 pb-2 text-sm font-medium">{k('weitere')}</h3>
      <div className="flex flex-col gap-2">
        {e.weitere.map((w, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              aria-label={k('weitereText')}
              placeholder={k('weitereText')}
              value={w.text}
              onChange={(ev) => {
                setze({ weitere: e.weitere.map((x, j) => (j === i ? { ...x, text: ev.target.value } : x)) })
              }}
            />
            <Input
              aria-label={k('weitereChf')}
              className="w-36 text-right"
              inputMode="decimal"
              defaultValue={w.rappen ? formatChf(w.rappen) : ''}
              onChange={(ev) => {
                setze({
                  weitere: e.weitere.map((x, j) => (j === i ? { ...x, rappen: parseChf(ev.target.value) ?? 0 } : x)),
                })
              }}
            />
            <Button
              size="icon"
              variant="ghost"
              aria-label={k('weitereWeg')}
              onClick={() => {
                setze({ weitere: e.weitere.filter((_, j) => j !== i) })
              }}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          onClick={() => {
            setze({ weitere: [...e.weitere, { text: '', rappen: 0 }] })
          }}
        >
          <Plus />
          {k('weitereNeu')}
        </Button>
      </div>
    </AkteAbschnitt>
  )
}
