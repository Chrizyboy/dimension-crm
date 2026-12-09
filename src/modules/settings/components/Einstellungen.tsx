import { ArrowUpRight, Search } from 'lucide-react'
import { Suspense, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ModulIcon } from '@/components/shared/ModulIcon'
import { NurAdministration } from '@/components/shared/NurAdministration'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Auswahl } from '@/components/ui/auswahl'
import { Skelett } from '@/components/ui/diverses'
import { Input } from '@/components/ui/input'
import { useTaste } from '@/hooks/useTaste'
import { hatRecht } from '@/lib/rechte'
import { cn } from '@/lib/utils'
import { reiterKnopfKlasse, reiterListeKlasse } from '@/components/ui/reiter'
import { useAnmeldung } from '@/stores/anmeldung'
import { useUi } from '@/stores/ui'
import type { EinstellungsBereich } from '@/types/einstellungen'
import type { ModulMeta } from '@/types/modul'
import { nachGruppen, sichtbareBereiche } from '../lib/bereiche'

/**
 * Reiter wie im alten CRM V234 (Chris 03.12.2026): Mein Konto, Änderungsprotokoll, Backup, Helpdesk, Papierkorb.
 * «Mein Konto» ist der erste Bereich; die Firmen-Einstellungen der Administration stehen darunter in der Liste
 * (in V234 die «Nutzerverwaltung» unter Mein Konto).
 */
const REITER_V234 = ['konto', 'protokoll', 'sicherung', 'helpdesk', 'papierkorb'] as const

/**
 * Einstellungen an einem Ort: oben die Reiter wie V234, im Reiter «Mein Konto» links die Bereiche in Gruppen mit
 * Suche, rechts der offene Bereich.
 * Bereiche kommen aus diesem Modul und aus den anderen Modulen (gesammelt in der Route).
 * Am Handy wird die Navigation zur Auswahlliste über dem Inhalt.
 */
export default function Einstellungen({
  bereiche,
  module,
  bereich,
  onBereich,
}: {
  bereiche: readonly EinstellungsBereich[]
  module: readonly ModulMeta[]
  /** Offener Bereich aus der Adresse (`?bereich=…`). */
  bereich?: string
  onBereich: (id: string) => void
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const ich = useAnmeldung((z) => z.ich)
  const status = useAnmeldung((z) => z.status)
  const [suche, setSuche] = useState('')
  const sucheRef = useRef<HTMLInputElement>(null)
  useTaste('/', () => sucheRef.current?.focus(), true, t('einstellungen.sucheKuerzel'))

  // Ohne Anmeldung (Vorschau ohne Datenbank) ist alles sichtbar, wie bei den Modulen.
  // Geschäftsleitung sieht die Bereiche der Administration zum Lesen (43A), ändern bleibt Administration.
  const darf = (b: EinstellungsBereich) =>
    status !== 'angemeldet' || hatRecht(ich, b.recht) || (b.recht === 'admin' && hatRecht(ich, 'gl'))
  const nurLesen = (b: EinstellungsBereich) => status === 'angemeldet' && !hatRecht(ich, b.recht)
  const erlaubt = useMemo(() => sichtbareBereiche(bereiche, darf), [bereiche, ich, status]) // eslint-disable-line react-hooks/exhaustive-deps
  const offen = erlaubt.find((b) => b.id === bereich) ?? erlaubt[0]
  // Eigener Reiter (Änderungsprotokoll, Backup, Helpdesk, Papierkorb) oder «Mein Konto» mit der Liste links.
  const eigeneReiter: readonly string[] = REITER_V234.slice(1)
  const reiter = offen && eigeneReiter.includes(offen.id) ? offen.id : 'konto'
  const reiterListe = REITER_V234.filter((id) => erlaubt.some((b) => b.id === id))
  const inListe = useMemo(() => erlaubt.filter((b) => !eigeneReiter.includes(b.id)), [erlaubt]) // eslint-disable-line react-hooks/exhaustive-deps
  const gefunden = useMemo(() => sichtbareBereiche(inListe, () => true, suche), [inListe, suche])
  const gruppen = nachGruppen(gefunden)
  const mitListe = reiter === 'konto' && inListe.length > 1

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      <Seitenkopf titel={t('einstellungen.titel')} beschreibung={t('einstellungen.beschreibung')} />
      {reiterListe.length > 1 && (
        <nav aria-label={t('einstellungen.reiter')} className={reiterListeKlasse}>
          {reiterListe.map((id) => (
            <button
              key={id}
              type="button"
              aria-current={id === reiter ? 'page' : undefined}
              onClick={() => {
                onBereich(id)
              }}
              className={reiterKnopfKlasse}
            >
              {t(`einstellungen.reiterV234.${id}`)}
            </button>
          ))}
        </nav>
      )}
      <div className={cn('grid gap-6', mitListe && 'lg:grid-cols-[16rem_minmax(0,1fr)]')}>
        <nav aria-label={t('einstellungen.titel')} className={cn('flex flex-col gap-3', !mitListe && 'hidden')}>
          <label className="relative block">
            <span className="sr-only">{t('einstellungen.suche')}</span>
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" aria-hidden />
            <Input
              ref={sucheRef}
              id="einstellungen-suche"
              value={suche}
              placeholder={t('einstellungen.suchePlatzhalter')}
              className="pl-8"
              autoComplete="off"
              onChange={(e) => {
                setSuche(e.target.value)
              }}
              onKeyDown={(e) => {
                const erster = gefunden[0]
                if (e.key === 'Enter' && erster) onBereich(erster.id)
              }}
            />
          </label>
          {/* Handy: eine Auswahlliste statt der langen Navigation. */}
          <div className="lg:hidden">
            <Auswahl
              id="einstellungen-bereich"
              aria-label={t('einstellungen.bereichWaehlen')}
              value={offen?.id ?? ''}
              onValueChange={onBereich}
              optionen={gefunden.map((b) => ({
                wert: b.id,
                text: `${t(`einstellungen.gruppe.${b.gruppe}`)} › ${b.titel[sprache]}`,
              }))}
            />
          </div>
          <div className="hidden flex-col gap-4 lg:flex">
            {gruppen.map((g) => (
              <div key={g.gruppe} className="flex flex-col gap-0.5">
                <h2 className="text-muted-foreground px-2 pb-1 text-xs font-semibold tracking-wide uppercase">
                  {t(`einstellungen.gruppe.${g.gruppe}`)}
                </h2>
                {g.bereiche.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-current={b.id === offen?.id ? 'page' : undefined}
                    onClick={() => {
                      onBereich(b.id)
                    }}
                    className={cn(
                      'hover:bg-muted focus-visible:ring-ring flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-2',
                      b.id === offen?.id && 'bg-muted font-semibold shadow-[inset_3px_0_0_var(--accent)]',
                    )}
                  >
                    <ModulIcon name={b.icon} className="text-muted-foreground size-4 shrink-0" />
                    <span className="min-w-0 truncate">{b.titel[sprache]}</span>
                  </button>
                ))}
              </div>
            ))}
            {gruppen.length === 0 && (
              <p className="text-muted-foreground px-2 text-sm">{t('einstellungen.nichtsGefunden', { suche })}</p>
            )}
          </div>
        </nav>

        <section className="flex min-w-0 flex-col gap-4" aria-labelledby="einstellungen-bereich-titel">
          {offen ? (
            <>
              {/* «Mein Konto» bringt seinen eigenen Kopf mit. */}
              <div className={cn('flex flex-wrap items-start justify-between gap-3', offen.id === 'konto' && 'hidden')}>
                <div className="flex flex-col gap-1">
                  <h2 id="einstellungen-bereich-titel" className="text-lg font-semibold">
                    {offen.titel[sprache]}
                  </h2>
                  <p className="text-muted-foreground max-w-3xl text-sm">{offen.beschreibung[sprache]}</p>
                </div>
                {offen.modulPfad && (
                  <a
                    href={`#${offen.modulPfad}`}
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
                  >
                    {t('einstellungen.zumModul')}
                    <ArrowUpRight className="size-4" aria-hidden />
                  </a>
                )}
              </div>
              <Suspense fallback={<Skelett className="h-64" />}>
                {nurLesen(offen) ? (
                  <NurAdministration>
                    <offen.Inhalt key={offen.id} module={module} />
                  </NurAdministration>
                ) : (
                  <offen.Inhalt key={offen.id} module={module} />
                )}
              </Suspense>
            </>
          ) : (
            <Leerzustand
              icon={Search}
              titel={t('einstellungen.keinBereich')}
              text={t('einstellungen.keinBereichText')}
            />
          )}
        </section>
      </div>
    </div>
  )
}
