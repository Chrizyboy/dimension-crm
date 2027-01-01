import { Calculator } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Kopfzelle, Tabelle, TabelleKoerper, TabelleKopf, Zeile, Zelle } from '@/components/ui/tabelle'
import { Skelett } from '@/components/ui/diverses'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { formatDatum } from '@/lib/format'
import { useWebsiteZahlen } from '../hooks/useWerbung'
import { prozent } from '../lib/werbeFormat'
import { rechnerAuswerten, type RechnerTeil } from '../lib/rechnerZahlen'

/** Quelle der Website (utm_source, google-ads, meta-ads) lesbar machen; leer = direkt oder ohne Angabe. */
function useQuellName() {
  const { t } = useTranslation()
  return (q: string) =>
    q === ''
      ? t('werbekontrolle.rechner.quelle.direkt')
      : q === 'google-ads'
        ? 'Google Ads'
        : q === 'meta-ads'
          ? 'Meta'
          : q
}

function Teile({ titel, teile }: { titel: string; teile: RechnerTeil[] }) {
  const { t } = useTranslation()
  if (!teile.length) return null
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{titel}</h3>
      <ul className="flex flex-col gap-1 text-sm">
        {teile.map((x) => (
          <li key={x.teil} className="border-border/60 flex justify-between gap-3 border-b py-1 last:border-0">
            <span>{x.teil || t('werbekontrolle.rechner.ohneSchritt')}</span>
            <span className="tabular-nums">{x.anzahl}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Karte «Rechner auf halora.ch» in der Werbe-Kontrolle (Chris 29.12.2026, Rechner-Prüfung Punkt 13). Berechnungen
 * ohne Kontakt schicken keine Mail mehr, die Website zählt sie nur; der Zeitplan holt die Zahlen stündlich. Zeigt den
 * Weg vom Öffnen bis zur Anfrage, wo abgebrochen wird und woher die Besucher kommen.
 */
export function WebsiteRechner({ von, bis }: { von: string; bis: string }) {
  const { t } = useTranslation()
  const quellName = useQuellName()
  const zahlen = useWebsiteZahlen(von, bis)
  const a = useMemo(() => (zahlen.data ? rechnerAuswerten(zahlen.data) : null), [zahlen.data])

  return (
    <Karte>
      <KarteKopf className="flex-col items-start gap-1">
        <KarteTitel>{t('werbekontrolle.rechner.titel')}</KarteTitel>
        <p className="text-muted-foreground text-sm">
          {t('werbekontrolle.rechner.erklaerung')}
          {a?.letzterTag ? ` ${t('werbekontrolle.rechner.stand', { datum: formatDatum(a.letzterTag) })}` : ''}
        </p>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-5">
        {zahlen.error ? (
          <Fehlerzustand details={zahlen.error.message} onNochmal={() => void zahlen.refetch()} />
        ) : !a ? (
          <Skelett className="h-32" />
        ) : !a.stufen[0]?.anzahl && !a.aufrufe && !a.abbrueche.length ? (
          <Leerzustand
            icon={Calculator}
            titel={t('werbekontrolle.rechner.leerTitel')}
            text={t('werbekontrolle.rechner.leer')}
          />
        ) : (
          <>
            <ol
              aria-label={t('werbekontrolle.rechner.weg')}
              className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]"
            >
              {a.stufen.map((s, i) => (
                <li key={s.schritt} className="bg-surface flex flex-col gap-0.5 rounded-lg border p-3">
                  <span className="text-xl font-semibold tabular-nums">{s.anzahl}</span>
                  <span className="text-sm">{t(`werbekontrolle.rechner.schritt.${s.schritt}`)}</span>
                  {i > 0 && s.anteil !== null ? (
                    <span className="text-muted-foreground text-xs">
                      {t('werbekontrolle.rechner.vonGeoeffnet', { anteil: prozent(s.anteil) })}
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
            <div className="grid gap-5 lg:grid-cols-2">
              <Teile titel={t('werbekontrolle.rechner.abbruch')} teile={a.abbrueche} />
              <Teile titel={t('werbekontrolle.rechner.offerte')} teile={a.offertSchritte} />
            </div>
            {a.quellen.length ? (
              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">{t('werbekontrolle.rechner.nachQuelle')}</h3>
                <Tabelle>
                  <TabelleKopf>
                    <Zeile>
                      <Kopfzelle>{t('werbekontrolle.rechner.quelleSpalte')}</Kopfzelle>
                      <Kopfzelle zahl>{t('werbekontrolle.rechner.schritt.rechner_offen')}</Kopfzelle>
                      <Kopfzelle zahl>{t('werbekontrolle.rechner.schritt.rechner_ergebnis')}</Kopfzelle>
                      <Kopfzelle zahl>{t('werbekontrolle.rechner.schritt.anfrage_gesendet')}</Kopfzelle>
                    </Zeile>
                  </TabelleKopf>
                  <TabelleKoerper>
                    {a.quellen.map((q) => (
                      <Zeile key={q.quelle}>
                        <Zelle className="font-medium">{quellName(q.quelle)}</Zelle>
                        <Zelle zahl>{q.offen}</Zelle>
                        <Zelle zahl>{q.ergebnis}</Zelle>
                        <Zelle zahl>{q.anfragen}</Zelle>
                      </Zeile>
                    ))}
                  </TabelleKoerper>
                </Tabelle>
              </section>
            ) : null}
            {a.aufrufe ? (
              <p className="text-muted-foreground text-sm">
                {t('werbekontrolle.rechner.aufrufe', { anzahl: a.aufrufe })}
              </p>
            ) : null}
          </>
        )}
      </KarteInhalt>
    </Karte>
  )
}
