import { Copy, ExternalLink, FileUp } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AkteAbschnitt } from '@/components/shared/AkteAbschnitt'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuswahl } from '@/hooks/useAuswahl'
import { meldeFehler } from '@/services/fehler'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { supabase } from '@/services/supabase'
import { useOffertAenderung } from '../hooks/useOfferten'
import { leseEturnityOfferte } from '../lib/eturnity'
import { eturnityText } from '../lib/eturnityKopie'
import { brauchtKi, ergaenzeMitKi, leseMitKi } from '../lib/pdfKi'
import { pdfZeilen } from '../lib/pdfText'
import { werteFuerOfferte, zusatzwerte } from '../lib/pdfUebernahme'
import { legeOfferteAn, legePdfAb, setzeWerte } from '../services/offerten'
import type { Eingang } from '../types'

/** Eturnity im Browser; Projekte legt Andy dort selbst an (keine offene Schnittstelle). */
const ETURNITY_URL = 'https://app.eturnity.com'

/**
 * Schneller Weg für Richtofferten (Chris 27.12.2026): Angaben mit einem Klick für Eturnity kopieren,
 * Eturnity öffnen, das fertige PDF hier ablegen. Die Offerte entsteht dann direkt bei diesem Lead,
 * ohne Umweg über den PDF-Import, und öffnet sich zum Senden.
 */
export function RichtofferteSchnell({
  eintrag: e,
  onOffertOeffnen,
}: {
  eintrag: Eingang
  onOffertOeffnen: (id: string, standort: 'muri' | 'bulle') => void
}) {
  const { t } = useTranslation()
  const interesse = useAuswahl('interesse')
  const [liest, setLiest] = useState(false)
  const anlegen = useOffertAenderung(async (datei: File): Promise<string> => {
    const zeilen = await pdfZeilen(datei)
    let werte = leseEturnityOfferte(zeilen)
    if (supabase && brauchtKi(werte)) {
      const k = await leseMitKi(zeilen).catch(() => null)
      if (k) werte = ergaenzeMitKi(werte, k)
    }
    const id = await legeOfferteAn({ verkaufschance_id: e.id, nummer: werte.nummer, ...werteFuerOfferte(werte) })
    await setzeWerte(id, zusatzwerte(werte), 'eturnity-pdf', true)
    await legePdfAb({ id, kontaktId: e.kontaktId }, datei)
    return id
  })

  async function kopiere() {
    const text = eturnityText(
      e,
      {
        kunde: t('offerten.richt.kunde'),
        adresse: t('offerten.richt.adresse'),
        telefon: t('offerten.richt.telefon'),
        interesse: t('offerten.richt.interesse'),
        kommentar: t('offerten.eingang.kommentar'),
        hinweis: t('offerten.eingang.hinweis'),
        notiz: t('offerten.eingang.notiz'),
      },
      interesse.text,
    )
    try {
      await navigator.clipboard.writeText(text)
      melde('ok', zweisprachig('offerten.richt.kopiert'))
    } catch (f) {
      meldeFehler(f, 'offerten.richt')
    }
  }

  async function lies(dateien: FileList | null) {
    const pdf = [...(dateien ?? [])].find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
    if (!pdf) return
    setLiest(true)
    try {
      const id = await anlegen.mutateAsync(pdf)
      melde('ok', zweisprachig('offerten.richt.angelegt'))
      onOffertOeffnen(id, e.standort ?? 'muri')
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'offerten.richt')
      melde('kritisch', zweisprachig(s ?? 'offerten.import.unlesbar'))
    } finally {
      setLiest(false)
    }
  }

  return (
    <AkteAbschnitt titel={t('offerten.richt.titel')}>
      <ol className="flex flex-col gap-3 text-sm">
        <li className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground w-5 font-mono">1</span>
          <Button size="sm" variant="secondary" onClick={() => void kopiere()}>
            <Copy />
            {t('offerten.richt.kopieren')}
          </Button>
          <a
            href={ETURNITY_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <ExternalLink />
            {t('offerten.richt.eturnity')}
          </a>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-muted-foreground w-5 pt-2 font-mono">2</span>
          <label
            onDragOver={(ev) => {
              ev.preventDefault()
            }}
            onDrop={(ev) => {
              ev.preventDefault()
              void lies(ev.dataTransfer.files)
            }}
            className="hover:bg-muted/60 focus-within:ring-ring flex flex-1 cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed p-3 focus-within:ring-2"
          >
            <FileUp className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
            <span>
              <span className="block font-medium">{liest ? t('offerten.pdf.liest') : t('offerten.richt.ablegen')}</span>
              <span className="text-muted-foreground block text-xs">{t('offerten.richt.ablegenHinweis')}</span>
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={liest}
              onChange={(ev) => void lies(ev.target.files)}
            />
          </label>
        </li>
      </ol>
    </AkteAbschnitt>
  )
}
