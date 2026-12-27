import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { Input } from '@/components/ui/input'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { formatChf, formatDatum, parseChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { useWerbeAuftraege } from '../hooks/useWerbung'
import { setzeWerbeAuftrag } from '../services/werbung'
import type { WerbeAuftrag } from '../types'

/** Ein Auftrag: Auftragssumme und Deckungsbeitrag erfassen oder ändern. */
function AuftragZeile({ a }: { a: WerbeAuftrag }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [betrag, setBetrag] = useState(a.betrag_rappen === null ? '' : formatChf(a.betrag_rappen))
  const [db, setDb] = useState(a.deckungsbeitrag_rappen === null ? '' : formatChf(a.deckungsbeitrag_rappen))
  const id = `auftrag-${a.verkaufschance_id}`
  return (
    <li className="grid gap-2 px-3 py-3 text-sm sm:grid-cols-[1fr_9rem_9rem_auto] sm:items-center">
      <span className="min-w-0">
        <span className="font-medium">{a.kunde ?? a.nummer}</span>{' '}
        <span className="text-muted-foreground">
          {a.projekt_nummer ?? a.nummer} · {formatDatum(a.auftrag_am)} · {a.kanal}
        </span>
        {a.deckungsbeitrag_rappen === null && (
          <span className="text-warn"> · {t('werbekontrolle.auftraege.fehlt')}</span>
        )}
      </span>
      <Input
        id={`${id}-betrag`}
        aria-label={t('werbekontrolle.auftraege.summe')}
        placeholder={t('werbekontrolle.auftraege.summe')}
        inputMode="decimal"
        value={betrag}
        onChange={(e) => {
          setBetrag(e.target.value)
        }}
      />
      <Input
        id={`${id}-db`}
        aria-label={t('werbekontrolle.auftraege.db')}
        placeholder={t('werbekontrolle.auftraege.db')}
        inputMode="decimal"
        value={db}
        onChange={(e) => {
          setDb(e.target.value)
        }}
      />
      <Button
        size="sm"
        disabled={parseChf(db) === null}
        laedt={laeuft}
        onClick={() => void aus(() => setzeWerbeAuftrag(a.verkaufschance_id, parseChf(betrag), parseChf(db)))}
      >
        {t('allgemein.speichern')}
      </Button>
    </li>
  )
}

/**
 * Aufträge aus Werbung (Anfrage über einen Werbe-Kanal): Auftragssumme kommt aus dem Vertrag, den Deckungsbeitrag
 * trägt man ein. Er zählt in «DB je Werbefranken» und geht als Wert an Google (nur mit Google-Klick).
 */
export function WerbeAuftraege() {
  const { t } = useTranslation()
  const q = useWerbeAuftraege()
  if (q.data && !q.data.length) return null
  return (
    <Karte>
      <KarteKopf className="flex-col items-start gap-1 py-3">
        <KarteTitel>{t('werbekontrolle.auftraege.titel')}</KarteTitel>
        <p className="text-muted-foreground text-sm">{t('werbekontrolle.auftraege.erklaerung')}</p>
      </KarteKopf>
      <KarteInhalt>
        {!q.data ? (
          <Skelett className="h-24" />
        ) : (
          <ul className="divide-y rounded-xl border">
            {q.data.map((a) => (
              <AuftragZeile key={a.verkaufschance_id} a={a} />
            ))}
          </ul>
        )}
      </KarteInhalt>
    </Karte>
  )
}
