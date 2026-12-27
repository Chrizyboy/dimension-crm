import { useTranslation } from 'react-i18next'
import { Skelett } from '@/components/ui/diverses'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import {
  useWerbeanfragen,
  useWerbeEinstellung,
  useWerbeEntscheide,
  useWerbeKampagnen,
  useWerbekosten,
} from '../hooks/useWerbung'
import { pruefMonat, zeitraumGrenzen } from '../lib/werbung'
import { PruefKarte } from './PruefKarte'

/**
 * Monatsprüfung (Chris 27.12.2026): je Kampagne die Zahlen des Vormonats, ein Vorschlag nach fester Regel, der
 * Entscheid mit Grund und der Verlauf Monat für Monat. Das neue Tagesbudget trägt man danach selbst in Google ein.
 */
export function WerbePruefung() {
  const { t } = useTranslation()
  const { von, bis } = zeitraumGrenzen('12m')
  const kampagnen = useWerbeKampagnen()
  const anfragen = useWerbeanfragen(von, bis)
  const kosten = useWerbekosten(von, bis)
  const entscheide = useWerbeEntscheide()
  const { monat, naechster } = pruefMonat()
  const bereit = kampagnen.data && anfragen.data && kosten.data && entscheide.data
  const einstellung = useWerbeEinstellung().data
  // Kanäle mit Preis je Lead (Solarguide) haben kein Tagesbudget: dort entscheidet die Menge, nicht diese Prüfung.
  const jeLead = new Set(einstellung?.kanaele.filter((x) => x.pro_lead_rappen).map((x) => x.id) ?? [])
  const offen = kampagnen.data?.filter((k) => k.status !== 'beendet' && !jeLead.has(k.kanal)) ?? []
  return (
    <Karte>
      <KarteKopf className="flex-col items-start gap-1 py-3">
        <KarteTitel>{t('werbekontrolle.pruefung.titel')}</KarteTitel>
        <p className="text-muted-foreground text-sm">{t('werbekontrolle.pruefung.erklaerung')}</p>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-4">
        {!bereit ? (
          <Skelett className="h-40" />
        ) : offen.length ? (
          offen.map((k) => (
            <PruefKarte
              key={k.id}
              kampagne={k}
              monat={monat}
              naechster={naechster}
              anfragen={anfragen.data}
              kosten={kosten.data}
              entscheide={entscheide.data.filter((e) => e.werbe_kampagne_id === k.id)}
            />
          ))
        ) : (
          <p className="text-muted-foreground text-sm">{t('werbekontrolle.pruefung.keine')}</p>
        )}
      </KarteInhalt>
    </Karte>
  )
}
