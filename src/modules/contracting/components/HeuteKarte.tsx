import { Link } from '@tanstack/react-router'
import { ArrowRight, CalendarClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Karte, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { formatDatum } from '@/lib/format'
import { useAnmeldung } from '@/stores/anmeldung'
import { useAutomatik, useDarfUebernehmen, useGrossprojekte, useRegeln } from '../hooks/useGrossprojekte'
import { name, zahl } from '../lib/anzeige'
import { heuteIso, heuteZuTun } from '../lib/pipeline'
import { PunkteMarke } from './PunkteMarke'

/**
 * Grossprojekte für «Mein Tag». Stört das Tagesgeschäft nicht (Entscheid 0082): Die Karte erscheint nur, wenn diese
 * Person etwas tun muss, also ein Projekt in Arbeit mit fälligem, überfälligem oder fehlendem nächstem Schritt, für das
 * sie verantwortlich ist, oder (nur wer übernehmen darf) starke Treffer der Wochenliste. Sonst bleibt sie ganz weg.
 */
export default function HeuteKarte() {
  const { t } = useTranslation()
  const ich = useAnmeldung((z) => z.ich)
  const alle = useGrossprojekte(Boolean(ich)).data ?? []
  const automatik = useAutomatik()
  const heute = heuteIso()
  const regeln = useRegeln().data
  const darf = useDarfUebernehmen()
  // Nur starke Treffer (ab der Glocken-Schwelle): Schwache bleiben in der Wochenliste und stören hier nicht.
  const ab = regeln?.melden_ab ?? 55
  const offen = darf ? alle.filter((g) => g.stand === 'pruefen' && !g.ausschluss && g.punkte >= ab) : []
  const faellig = automatik
    ? heuteZuTun(
        // Wie die Glocke: die verantwortliche Person, ohne Verantwortliche wer übernehmen darf.
        alle.filter((g) => g.verantwortlich_id === ich?.id || (darf && !g.verantwortlich_id)),
        heute,
      )
    : []
  if (faellig.length === 0 && offen.length === 0) return null

  return (
    <Karte className="overflow-hidden">
      <KarteKopf className="flex items-center justify-between">
        <KarteTitel>{t('grossprojekte.heute.titel')}</KarteTitel>
        <Link to="/contracting" className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs">
          {offen.length > 0
            ? t('grossprojekte.heute.alle', { count: offen.length })
            : t('grossprojekte.heute.zurListe')}
          <ArrowRight className="size-3.5" />
        </Link>
      </KarteKopf>
      {faellig.length > 0 && (
        <>
          <h3 className="text-muted-foreground px-4 pt-2 text-xs font-semibold">{t('grossprojekte.heute.faellig')}</h3>
          <ul className="divide-y">
            {faellig.slice(0, 5).map((g) => {
              const spaet = !!g.naechster_schritt_am && g.naechster_schritt_am < heute
              return (
                <li key={g.id}>
                  <a
                    href={`#/contracting?projekt=${g.id}`}
                    className="hover:bg-surface-2 flex flex-col gap-1 px-4 py-2 text-sm"
                  >
                    <span className="line-clamp-1 font-medium">{name(g)}</span>
                    {g.naechster_schritt ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="line-clamp-2 min-w-0 flex-1">{g.naechster_schritt}</span>
                        <Badge ton={spaet ? 'kritisch' : 'warnung'}>
                          <CalendarClock />
                          {spaet
                            ? `${t('grossprojekte.projekt.ueberfaellig')} · ${formatDatum(g.naechster_schritt_am ?? '')}`
                            : formatDatum(g.naechster_schritt_am ?? '')}
                        </Badge>
                      </span>
                    ) : (
                      <Badge ton="warnung" className="self-start">
                        {t('grossprojekte.pipeline.ohneSchritt')}
                      </Badge>
                    )}
                  </a>
                </li>
              )
            })}
          </ul>
          {offen.length > 0 && (
            <h3 className="text-muted-foreground border-t px-4 pt-2 text-xs font-semibold">
              {t('grossprojekte.heute.entscheiden')}
            </h3>
          )}
        </>
      )}
      {offen.length > 0 && (
        <ul className="divide-y">
          {offen.slice(0, 3).map((g) => (
            <li key={g.id}>
              {/* Titel auf eigener Zeile, Punkte und Grösse darunter: in der schmalen Karte bliebe sonst vom Namen nichts. */}
              <a
                href={`#/contracting?projekt=${g.id}`}
                className="hover:bg-surface-2 flex flex-col gap-1 px-4 py-2 text-sm"
              >
                <span className="line-clamp-2">{name(g)}</span>
                <span className="flex flex-wrap items-center gap-2">
                  <PunkteMarke g={g} t={t} />
                  <span className="text-muted-foreground zahlen text-xs">
                    {[
                      g.gemeinde,
                      g.schaetzung.kwp ? t('grossprojekte.auswahl.kwpDach', { kwp: zahl(g.schaetzung.kwp) }) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Karte>
  )
}
