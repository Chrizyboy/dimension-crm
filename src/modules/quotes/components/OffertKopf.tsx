import { useNavigate } from '@tanstack/react-router'
import {
  ArrowLeft,
  Calculator,
  CalendarClock,
  Check,
  Contact,
  FilePlus2,
  FileSignature,
  Hammer,
  Mail,
  Undo2,
  Users,
  X,
  FileCheck2,
} from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auftragskette } from '@/components/shared/Auftragskette'
import { MandatVerschiebenKnopf } from '@/components/shared/mandat/MandatVerschieben'
import { useMandatZiel } from '@/hooks/useMandatZiel'
import { InPapierkorbKnopf } from '@/components/shared/papierkorb/InPapierkorbKnopf'
import { AblageLink } from '@/components/shared/AblageLink'
import { Knopfleiste } from '@/components/shared/Knopfleiste'
import { Aenderungsverlauf } from '@/components/shared/Aenderungsverlauf'
import { AufgabeKnopf } from '@/components/shared/AufgabeKnopf'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatDatum } from '@/lib/format'
import { formatKundennummer } from '@/lib/kontakt'
import { hatRecht } from '@/lib/rechte'
import { useAnmeldung } from '@/stores/anmeldung'
import type { Offerte } from '../types'
import type { Entscheid } from './EntscheidDialog'
import { OFFERTEN_ZUSAETZE } from '../lib/zusaetze'
import { NachfassChip, OffertStand } from './OffertStand'
import { OffertMail } from './OffertMail'

const EntscheidDialog = lazy(() => import('./EntscheidDialog'))
const VersionDialog = lazy(() => import('./VersionDialog'))
const ZurueckDialog = lazy(() => import('./ZurueckDialog'))

/**
 * Kopf der Offert-Seite: zurück, Nummer, Kunde und Titel, Merkmale (Stand, Nachfassen, Gültigkeit, Chance,
 * Werkvertrag, Ablage), wer verkauft und wer offeriert, und alle Aktionen (Entscheid, Auftrag, neue Version,
 * zurück zur Offerte, Kalkulation, Mail, Lead, Kundenakte).
 */
export function OffertKopf({
  o,
  dokumente,
  onZurueck,
}: {
  o: Offerte
  dokumente: { id: string; name: string }[]
  onZurueck: () => void
}) {
  const { t } = useTranslation()
  const mandatZiel = useMandatZiel()
  const navigate = useNavigate()
  const wvStatus = useAuswahl('werkvertragstatus')
  const [entscheid, setEntscheid] = useState<Entscheid | null>(null)
  const [version, setVersion] = useState(false)
  // «Verbindliche Offerte erstellen» öffnet «Neue Version» mit gesetztem Häkchen (Prüfrunde 5, S4/K5-02).
  const [verbindlich, setVerbindlich] = useState(false)
  const [zurueck, setZurueck] = useState(false)
  const [mail, setMail] = useState(false)
  const ich = useAnmeldung((z) => z.ich)
  const versendet = o.status === 'offeriert'
  const angenommen = o.status === 'angenommen'

  return (
    <header className="flex flex-col gap-3">
      <button
        type="button"
        onClick={onZurueck}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-1 self-start rounded text-sm outline-none focus-visible:ring-2"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t('offerten.seite.zurueck')}
      </button>
      <Auftragskette art="offerte" id={o.id} />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-semibold text-balance">
          <span className="zahlen text-muted-foreground mr-2 font-mono text-base">{o.nummer}</span>
          {o.name}
          {o.titel && <span className="text-muted-foreground font-normal"> · {o.titel}</span>}
        </h1>
        <div className="flex flex-wrap items-center gap-1.5">
          <OffertStand stand={o.stand} />
          {versendet && <NachfassChip offerte={o} />}
          {o.imEingang && <Badge ton="info">{t('offerten.akte.imEingang')}</Badge>}
          {o.richtofferte && <Badge ton="info">{t('offerten.akte.richtofferte')}</Badge>}
          {o.status !== 'angenommen' && o.status !== 'verloren' && (OFFERTEN_ZUSAETZE || o.chanceProzent !== null) && (
            <Badge>{t('offerten.chance.kurz', { p: o.chance })}</Badge>
          )}
          {versendet && o.gueltigBis && (
            <Badge ton={o.abgelaufen ? 'warnung' : 'neutral'}>
              {t(o.abgelaufen ? 'offerten.seite.abgelaufen' : 'offerten.seite.gueltig', {
                datum: formatDatum(o.gueltigBis),
              })}
            </Badge>
          )}
          {o.werkvertragStatus && (
            <Badge ton="marke">
              {t('offerten.akte.werkvertrag')}: {wvStatus.text(o.werkvertragStatus)}
            </Badge>
          )}
          <AblageLink offerteId={o.id} />
          <span className="text-muted-foreground text-sm">
            {[
              formatKundennummer(o.kundennummer),
              o.standort ? t(`offerten.standort.${o.standort}`) : null,
              o.verkaufPersonName ? t('offerten.seite.verkauf', { name: o.verkaufPersonName }) : null,
              o.verantwortlichName ? t('offerten.seite.offerte', { name: o.verantwortlichName }) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
      </div>
      <Knopfleiste haupt="erste">
        {o.richtofferte && !angenommen && o.status !== 'verloren' && (
          <Button
            size="sm"
            onClick={() => {
              setVerbindlich(true)
              setVersion(true)
            }}
          >
            <FileCheck2 />
            {t('offerten.akte.verbindlichErstellen')}
          </Button>
        )}
        {versendet && (
          <>
            {/* Eine Richtofferte ist unverbindlich: annehmen geht erst mit der verbindlichen Offerte. */}
            {!o.richtofferte && (
              <Button
                size="sm"
                onClick={() => {
                  setEntscheid('angenommen')
                }}
              >
                <Check />
                {t('offerten.nachfassen.angenommen')}
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEntscheid('vertagt')
              }}
            >
              <CalendarClock />
              {t('offerten.nachfassen.vertagt')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEntscheid('verloren')
              }}
            >
              <X />
              {t('offerten.nachfassen.abgelehnt')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEntscheid('verbaut')
              }}
            >
              <Hammer />
              {t('offerten.nachfassen.verbaut')}
            </Button>
          </>
        )}
        {angenommen && (
          <Button
            size="sm"
            onClick={() => {
              void navigate({ to: '/workcontracts', search: { auftrag: o.id } })
            }}
          >
            <FileSignature />
            {t(o.projektId ? 'offerten.akte.konditionen' : 'offerten.akte.auftrag')}
          </Button>
        )}
        {/* Prüfrunde 6 (Verkauf N10): nach der Annahme keine neue Version und keine Offert-Mail mehr. */}
        {!angenommen && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setVersion(true)
            }}
          >
            <FilePlus2 />
            {t('offerten.akte.version')}
          </Button>
        )}
        {!angenommen && o.status !== 'in_arbeit' && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setZurueck(true)
            }}
          >
            <Undo2 />
            {t('offerten.akte.zurueck')}
          </Button>
        )}
        {/* Kalkulation nur mit Recht «Preise»: sonst endete der Knopf in einer leeren Preisliste (Prüfung 1.1.2027). */}
        {hatRecht(ich, 'preise') && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              void navigate({ to: '/pricing', search: { ansicht: 'kalkulation', offerte: o.id } })
            }}
          >
            <Calculator />
            {t('offerten.akte.kalkulation')}
          </Button>
        )}
        {o.email && !angenommen && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setMail(true)
            }}
          >
            <Mail />
            {t('mail.perMail')}
          </Button>
        )}
        {o.verkaufschanceId && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              void navigate({ to: '/sales', search: { lead: o.verkaufschanceId ?? '' } })
            }}
          >
            <Users />
            {t('offerten.akte.lead')}
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            void navigate({ to: '/customers', search: { kunde: o.kontaktId } })
          }}
        >
          <Contact />
          {t('offerten.akte.kundenakte')}
        </Button>
        <AufgabeKnopf bezugTabelle="offerten" bezugId={o.id} />
        <Aenderungsverlauf
          bezuege={[
            { tabelle: 'offerten', id: o.id },
            ...(o.verkaufschanceId ? [{ tabelle: 'verkaufschancen', id: o.verkaufschanceId }] : []),
          ]}
          titel={[o.nummer, o.name].filter(Boolean).join(' · ')}
        />
        {mandatZiel && (
          <MandatVerschiebenKnopf
            ziel={mandatZiel}
            tabelle="offerten"
            id={o.id}
            name={[o.nummer, o.titel].filter(Boolean).join(' ')}
            onFertig={onZurueck}
            size="sm"
          />
        )}
        <InPapierkorbKnopf
          tabelle="offerten"
          id={o.id}
          name={[o.nummer, o.titel].filter(Boolean).join(' ')}
          onFertig={onZurueck}
          size="sm"
        />
      </Knopfleiste>
      {mail && (
        <OffertMail
          o={o}
          dokumente={dokumente}
          onSchliessen={() => {
            setMail(false)
          }}
        />
      )}
      <Suspense>
        {entscheid && (
          <EntscheidDialog
            offerten={[o]}
            ziel={entscheid}
            onSchliessen={() => {
              setEntscheid(null)
            }}
          />
        )}
        {version && (
          <VersionDialog
            o={o}
            verbindlichVorgabe={verbindlich}
            onSchliessen={() => {
              setVersion(false)
              setVerbindlich(false)
            }}
          />
        )}
        {zurueck && (
          <ZurueckDialog
            o={o}
            onSchliessen={() => {
              setZurueck(false)
            }}
          />
        )}
      </Suspense>
    </header>
  )
}

/**
 * Anhänge für die Offert-Mail: angekreuzt ist das neueste PDF (die Liste kommt neueste zuerst), nicht ein
 * Foto oder eine Kalkulation, die zufällig zuoberst liegt (Prüfung 1.1.2027).
 */
