import { ClipboardList, Copy, MessageSquareReply } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatDatum } from '@/lib/format'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { useVorOrtEinstellung } from '../hooks/useVorOrt'
import { startBereiche, type VorOrtDaten } from '../lib/vorOrt'
import { KURZ, offenePunkte, uebergabeText, uebergabeZeilen } from '../lib/vorOrtUebergabe'
import { tagIn } from '../lib/vorOrtAbgleich'
import { vorOrtAufgabe } from '../services/vorOrt'
import type { Geschaeft } from '../types'

interface Props {
  g: Geschaeft
  verkaufschanceId: string
  daten: VorOrtDaten
  ordner: readonly (string | null)[]
}

/**
 * Übergabe an den Innendienst (Prüfung ChatGPT 31.12.2026): Andy soll in zwei Minuten wissen, was er offerieren
 * soll. Oben das Wichtigste und was noch offen ist (mit «Rückfrage» an den Aussendienst), darunter alle Angaben,
 * dazu «Für Eturnity kopieren».
 */
export function VorOrtUebergabe({ g, verkaufschanceId, daten, ordner }: Props) {
  const { t, i18n } = useTranslation()
  const sprache = i18n.language === 'fr' ? 'fr' : 'de'
  const einstellung = useVorOrtEinstellung()
  const [gefragt, setGefragt] = useState<string[]>([])
  const bereiche = startBereiche(daten, g.interesse, einstellung)
  const zeilen = uebergabeZeilen(daten, bereiche, einstellung, sprache)
  const kurz = KURZ.map((k) => zeilen.find((z) => z.schluessel === k)).filter((z) => z !== undefined)
  const offen = offenePunkte(daten, bereiche, ordner, einstellung, sprache)
  const bereichText = einstellung.bereiche
    .filter((b) => bereiche.includes(b.schluessel))
    .map((b) => b.text[sprache])
    .join(', ')
  const ergebnis = daten.ergebnis
    ? t(`verkauf.vorOrt.ergebnis_${daten.ergebnis}`)
    : t('verkauf.vorOrt.nichtAbgeschlossen')
  const fotos = ordner.filter((o) => o?.startsWith('besichtigung_')).length
  const fragen = daten.von ?? g.terminPersonId ?? g.personId

  async function kopieren() {
    const adresse = [g.strasse, [g.plz, g.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')
    const text = uebergabeText(
      { name: g.name, adresse, bereiche: bereichText, ergebnis, offenTitel: t('verkauf.vorOrt.offenTitel') },
      daten,
      bereiche,
      ordner,
      einstellung,
      sprache,
    )
    try {
      await navigator.clipboard.writeText(text)
      melde('ok', { de: 'Kopiert, in Eturnity einfügen', fr: 'Copié, coller dans Eturnity' })
    } catch (f) {
      meldeFehler(f, 'vor-ort-kopieren')
    }
  }

  async function rueckfrage(punkt: string, schluessel: string) {
    if (!fragen) return
    try {
      await vorOrtAufgabe({
        verkaufschanceId,
        personId: fragen,
        titel: t('verkauf.vorOrt.rueckfrageTitel', { name: g.name, punkt }),
        faelligAm: tagIn(1),
      })
      setGefragt((a) => [...a, schluessel])
      melde('ok', { de: 'Rückfrage als Aufgabe gesendet', fr: 'Question envoyée comme tâche' })
    } catch (f) {
      meldeFehler(f, 'vor-ort-rueckfrage')
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4" aria-labelledby="vor-ort-uebergabe">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 id="vor-ort-uebergabe" className="flex items-center gap-2 text-base font-semibold">
            <ClipboardList className="size-4" aria-hidden="true" />
            {t('verkauf.vorOrt.uebergabe')}
          </h3>
          <p className="text-muted-foreground text-sm">
            {[bereichText, ergebnis, daten.abgeschlossenAm ? formatDatum(daten.abgeschlossenAm) : null]
              .filter(Boolean)
              .join(' · ')}
            {' · '}
            {t('verkauf.vorOrt.anzahlFotos', { anzahl: fotos })}
          </p>
        </div>
        <Button variant="secondary" onClick={() => void kopieren()}>
          <Copy />
          {t('verkauf.vorOrt.eturnity')}
        </Button>
      </div>
      {daten.offen && <p className="bg-warn-soft rounded-lg p-3 text-sm whitespace-pre-line">{daten.offen}</p>}
      {kurz.length > 0 && (
        <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[minmax(9rem,auto)_1fr]">
          {kurz.map((z) => (
            <div key={z.schluessel} className="contents">
              <dt className="text-muted-foreground">{z.titel}</dt>
              <dd className="whitespace-pre-line">{z.wert}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-col gap-1">
        <h4 className="text-sm font-semibold">{t('verkauf.vorOrt.offenTitel')}</h4>
        {offen.length === 0 ? (
          <p className="text-ok text-sm">{t('verkauf.vorOrt.nichtsOffen')}</p>
        ) : (
          <ul className="flex flex-col">
            {offen.map((p, i) => (
              <li
                key={`${p.art}:${p.schluessel}:${String(i)}`}
                className="flex min-h-11 items-center gap-2 border-b text-sm last:border-b-0"
              >
                <span className="flex-1">{p.text}</span>
                {fragen && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={gefragt.includes(p.schluessel)}
                    onClick={() => void rueckfrage(p.text, p.schluessel)}
                  >
                    <MessageSquareReply />
                    {gefragt.includes(p.schluessel) ? t('verkauf.vorOrt.gefragt') : t('verkauf.vorOrt.rueckfrage')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          {t('verkauf.vorOrt.alleAngaben', { anzahl: zeilen.length })}
        </summary>
        <dl className="mt-2 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[minmax(9rem,auto)_1fr]">
          {zeilen.map((z) => (
            <div key={z.schluessel} className="contents">
              <dt className="text-muted-foreground">{z.titel}</dt>
              <dd className="whitespace-pre-line">{z.wert}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}
