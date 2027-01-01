import { BadgeDollarSign } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Kennzahlleiste } from '@/components/shared/Kennzahlleiste'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Skelett } from '@/components/ui/diverses'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { useAnmeldung } from '@/stores/anmeldung'
import { useMandat } from '@/stores/mandat'
import { useWerbeanfragen, useWerbeEinstellung, useWerbeKampagnen, useWerbekosten } from '../hooks/useWerbung'
import { kostenSichtbar } from '../lib/rechte'
import { pfad, werbeSumme, werbeTabelle, zeitraumGrenzen } from '../lib/werbung'
import { WERBE_GRUPPIERUNGEN, WERBE_ZEITRAEUME, type WerbeGruppierung, type WerbeZeitraum } from '../types'
import { WerbeAuftraege } from './WerbeAuftraege'
import { WerbeKampagnen } from './WerbeKampagnen'
import { WerbePruefung } from './WerbePruefung'
import { chf, chfGanz, jeFranken } from '../lib/werbeFormat'
import { WerbeTabelle } from './WerbeTabelle'
import { WebsiteRechner } from './WebsiteRechner'

/**
 * Reiter «Werbung» (Chris 27.12.2026, Entscheid 0069): was jede Werbung kostet und bringt, je Bereich (Solar,
 * Wärmepumpe, Klima, Dach) und Kanal. Google kommt jeden Morgen automatisch, die übrigen Kanäle trägt man monatlich
 * ein. Darunter die Monatsprüfung mit Entscheid-Protokoll, die Aufträge mit Deckungsbeitrag und die Kampagnen.
 */
export function Werbung() {
  const { t, i18n } = useTranslation()
  const ich = useAnmeldung((z) => z.ich)
  const darf = kostenSichtbar(ich)
  const [zeitraum, setZeitraum] = useState<WerbeZeitraum>('90t')
  const [gruppe, setGruppe] = useState<WerbeGruppierung>('bereich')
  const { von, bis } = zeitraumGrenzen(zeitraum)
  const anfragen = useWerbeanfragen(von, bis, darf)
  const kosten = useWerbekosten(von, bis, darf)
  const kampagnenQ = useWerbeKampagnen(darf).data
  const einstellung = useWerbeEinstellung().data
  const sprache = i18n.language === 'fr' ? 'fr' : 'de'
  // Rechner-Zahlen liefert nur die Website von Halora (Chris 29.12.2026).
  const halora = useMandat((z) => z.aktiv) === 'halora'

  const zeilen = useMemo(() => {
    if (!anfragen.data || !kosten.data) return null
    const kampagnen = kampagnenQ ?? []
    const bereich = (id: string) => einstellung?.bereiche.find((b) => b.id === id)?.[sprache] ?? id
    const kanal = (id: string) => einstellung?.kanaele.find((b) => b.id === id)?.[sprache] ?? id
    return werbeTabelle(gruppe, anfragen.data, kosten.data, (s, x) => {
      if (gruppe === 'bereich') return bereich(s)
      if (gruppe === 'kanal') return kanal(s)
      if (gruppe === 'kampagne') {
        const k = kampagnen.find((y) => y.id === s)
        return k ? `${k.name} · ${kanal(k.kanal)}` : ('kampagne_name' in x && x.kampagne_name) || s
      }
      if (gruppe === 'anzeige') return 'ebene' in x && x.anzeige ? x.anzeige : s
      if (gruppe === 'zielseite') return pfad(s) ?? s
      return s
    })
  }, [anfragen.data, kosten.data, gruppe, kampagnenQ, einstellung, sprache])

  if (!darf) {
    return <Leerzustand icon={BadgeDollarSign} titel={t('werbekontrolle.titel')} text={t('werbekontrolle.keinRecht')} />
  }
  const fehler = anfragen.error ?? kosten.error
  const summe = anfragen.data && kosten.data ? werbeSumme(anfragen.data, kosten.data) : null
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">{t('werbekontrolle.erklaerung')}</p>
        <Filterchips
          einzeln
          beschriftung={t('werbekontrolle.zeitraum')}
          optionen={WERBE_ZEITRAEUME.map((z) => ({ wert: z, text: t(`werbekontrolle.zeitraeume.${z}`) }))}
          gewaehlt={[zeitraum]}
          onChange={(w) => {
            if (w[0]) setZeitraum(w[0] as WerbeZeitraum)
          }}
        />
      </div>
      {fehler ? (
        <Fehlerzustand
          details={fehler.message}
          onNochmal={() => {
            void anfragen.refetch()
            void kosten.refetch()
          }}
        />
      ) : !summe || !zeilen ? (
        <Skelett className="h-48" />
      ) : (
        <>
          <Kennzahlleiste
            beschriftung={t('werbekontrolle.kacheln')}
            zahlen={[
              { id: 'kosten', wert: chfGanz(summe.kosten_rappen), text: t('werbekontrolle.kachel.kosten') },
              { id: 'anfragen', wert: summe.anfragen, text: t('werbekontrolle.kachel.anfragen') },
              { id: 'kpa', wert: chf(summe.kosten_je_anfrage), text: t('werbekontrolle.kachel.kostenJeAnfrage') },
              { id: 'db', wert: chfGanz(summe.db_rappen), text: t('werbekontrolle.kachel.db'), leer: !summe.db_rappen },
              {
                id: 'dbjf',
                wert: jeFranken(summe.db_je_franken),
                text: t('werbekontrolle.kachel.dbJeFranken'),
                leer: summe.db_je_franken === null,
                ...(summe.db_je_franken !== null
                  ? { ton: summe.db_je_franken >= 1 ? ('ok' as const) : ('warnung' as const) }
                  : {}),
              },
            ]}
          />
          <Karte>
            <KarteKopf className="flex-col items-start gap-2 lg:flex-row lg:items-center lg:justify-between">
              <KarteTitel>{t('werbekontrolle.tabelle')}</KarteTitel>
              <Filterchips
                einzeln
                beschriftung={t('werbekontrolle.gruppierung')}
                optionen={WERBE_GRUPPIERUNGEN.map((g) => ({ wert: g, text: t(`werbekontrolle.nach.${g}`) }))}
                gewaehlt={[gruppe]}
                onChange={(w) => {
                  if (w[0]) setGruppe(w[0] as WerbeGruppierung)
                }}
              />
            </KarteKopf>
            <KarteInhalt>
              {zeilen.length ? (
                <WerbeTabelle zeilen={zeilen} erste={t(`werbekontrolle.nach.${gruppe}`)} />
              ) : (
                <p className="text-muted-foreground text-sm">{t('werbekontrolle.leer')}</p>
              )}
            </KarteInhalt>
          </Karte>
        </>
      )}
      {halora ? <WebsiteRechner von={von} bis={bis} /> : null}
      <WerbePruefung />
      <WerbeAuftraege />
      <WerbeKampagnen />
    </div>
  )
}
