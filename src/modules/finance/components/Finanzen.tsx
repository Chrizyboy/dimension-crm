import { Eye, EyeOff, Landmark } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { Reiter, ReiterInhalt, ReiterKnopf, ReiterListe } from '@/components/ui/reiter'
import { supabase } from '@/services/supabase'
import { useFinanzen } from '../hooks/useFinanzen'
import { fuerFirma, reserveFuer } from '../lib/firma'
import { REITER, type Bewegung, type Reiter as ReiterTyp } from '../types'
import { Kontostand } from './Abschluss'
import type { BewegungAktion } from './BewegungZeile'
import { Cockpit } from './Cockpit'
import { Fenster, type FinanzFenster } from './Fenster'
import { Eingaenge } from './Eingaenge'
import { Fixkosten } from './Fixkosten'
import { Material } from './Material'
import { Uebersicht } from './Uebersicht'
import { Marge } from './Marge'
import { Zahlungen } from './Zahlungen'

/**
 * Finanzen für Geschäftsleitung und Buchhaltung (nur mit Recht «finanzen», Entscheid 0057), Reiter wie im alten CRM
 * V234: Übersicht (Kacheln, Wochen), Zahlungen (Lieferantenrechnungen mit Freigabe), Material, Fixkosten, Eingänge,
 * Bank (Kontostand); dahinter Projekte & Marge. Zahllauf, Kontoauszug,
 * MWST-Schätzung und Monatsabschluss sind seit 27.11.2026 ausgeblendet (nie besprochen). Oben die Wahl der Gesellschaft (Muri GmbH, Bulle Sàrl oder beide).
 * #/finance?reiter=…
 */
export default function Finanzen({ reiter, onReiter }: { reiter: ReiterTyp; onReiter: (r: ReiterTyp) => void }) {
  const { t } = useTranslation()
  const daten = useFinanzen()
  const [fenster, setFenster] = useState<FinanzFenster>(null)
  const [lohnZeigen, setLohnZeigen] = useState(false)
  const [firma, setFirma] = useState<string | null>(null)

  if (!supabase) {
    return (
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6">
        <Leerzustand icon={Landmark} titel={t('finanzen.titel')} text={t('projekte.ohneDatenbank')} />
      </div>
    )
  }
  const aktion = (b: Bewegung, a: BewegungAktion) => {
    if (b.quelle === 'mwst') {
      const [f, p] = b.id.split('|')
      if (f && p) setFenster({ art: 'mwst', firma: f, periode: p })
      return
    }
    setFenster({ art: 'aktion', b, a })
  }
  const alle = daten.data
  const d = alle ? fuerFirma(alle, firma) : undefined
  const reserve = alle ? reserveFuer(alle, firma) : 0

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      <Seitenkopf
        titel={t('finanzen.titel')}
        beschreibung={t('finanzen.beschreibung')}
        aktionen={
          <Button
            variant="secondary"
            onClick={() => {
              setLohnZeigen(!lohnZeigen)
            }}
          >
            {lohnZeigen ? <EyeOff /> : <Eye />}
            {lohnZeigen ? t('finanzen.lohnVerbergen') : t('finanzen.lohnZeigen')}
          </Button>
        }
      />
      <Reiter
        value={reiter}
        onValueChange={(r) => {
          onReiter(r as ReiterTyp)
        }}
      >
        {/* Gesellschaft neben den Reitern statt darüber: der Kopf ist so in jedem Bereich gleich aufgebaut. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ReiterListe hoechstens={REITER.length}>
            {REITER.map((r) => (
              <ReiterKnopf key={r} value={r}>
                {t(`finanzen.reiter.${r}`)}
              </ReiterKnopf>
            ))}
          </ReiterListe>
          {alle && alle.firmen.length > 1 && (
            <Filterchips
              einzeln
              beschriftung={t('finanzen.gesellschaft')}
              optionen={[
                { wert: 'beide', text: t('finanzen.firmaWahl.beide') },
                ...alle.firmen.map((f) => ({ wert: f.id, text: f.name })),
              ]}
              gewaehlt={[firma ?? 'beide']}
              onChange={([f]) => {
                if (f) setFirma(f === 'beide' ? null : f)
              }}
            />
          )}
        </div>
        {daten.error ? (
          <Fehlerzustand details={String(daten.error)} onNochmal={() => void daten.refetch()} className="mt-4" />
        ) : !d || !alle ? (
          <Skelett className="mt-4 h-96" />
        ) : (
          <>
            {/* Übersicht wie V234: Kacheln und «Heute zu tun», darunter die Wochen der Liquidität. */}
            <ReiterInhalt value="uebersicht" className="flex flex-col gap-4 pt-4">
              <Cockpit daten={d} reserve={reserve} onReiter={onReiter} />
              <Uebersicht daten={d} reserve={reserve} lohnZeigen={lohnZeigen} onAktion={aktion} nurWochen />
            </ReiterInhalt>
            <ReiterInhalt value="zahlungen" className="pt-4">
              <Zahlungen
                daten={d}
                lohnZeigen={lohnZeigen}
                onAktion={aktion}
                onNeu={() => {
                  setFenster({ art: 'zahlung', id: null })
                }}
              />
            </ReiterInhalt>
            <ReiterInhalt value="material" className="pt-4">
              <Material
                daten={d}
                onBearbeiten={(m) => {
                  setFenster({ art: 'material', id: m?.id ?? null })
                }}
              />
            </ReiterInhalt>
            <ReiterInhalt value="fixkosten" className="pt-4">
              <Fixkosten
                daten={d}
                lohnZeigen={lohnZeigen}
                onBearbeiten={(f) => {
                  setFenster({ art: 'fix', id: f?.id ?? null })
                }}
              />
            </ReiterInhalt>
            <ReiterInhalt value="eingaenge" className="pt-4">
              <Eingaenge
                daten={d}
                onAktion={aktion}
                onNeu={() => {
                  setFenster({ art: 'eingang', id: null })
                }}
              />
            </ReiterInhalt>
            {/* Bank: Konten je Gesellschaft (von Hand) und der Kontostand wie in V233/V234. */}
            <ReiterInhalt value="bank" className="pt-4">
              <Kontostand daten={d} onFenster={setFenster} />
            </ReiterInhalt>
            <ReiterInhalt value="marge" className="pt-4">
              <Marge daten={d} firmaId={firma} />
            </ReiterInhalt>
            {/* Dialoge sehen immer alle Daten, damit eine Änderung der Gesellschaft im Formular möglich bleibt. */}
            <Fenster
              fenster={fenster}
              daten={alle}
              onSchliessen={() => {
                setFenster(null)
              }}
            />
          </>
        )}
      </Reiter>
    </div>
  )
}
