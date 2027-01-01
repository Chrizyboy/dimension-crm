import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { useAuswahl } from '@/hooks/useAuswahl'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { ladePortalPersonen, portalPersonEinladen } from '../services/portal'
import { Fenster } from './PortalDialoge'

/** Gebäude des Kunden für die Auswahl im Fenster. */
export interface PortalGebaeude {
  id: string
  adresse: string
}

const TON = { aktiv: 'ok', eingeladen: 'info', gesperrt: 'kritisch' } as const
const LEER = { vorname: '', nachname: '', email: '', rolle: 'mitbewohner' }

/**
 * «Personen mit Zugang» (Entscheid 0074): wer sieht die Gebäude dieses Kunden im Portal, und eine weitere Person
 * einladen (Partnerin, Mitbewohner, Verwaltung). Die Einladung geht wie jede andere über den Ausgangskorb.
 */
export function PortalPersonenDialog({
  kontaktId,
  gebaeude,
  onSchliessen,
}: {
  kontaktId: string
  gebaeude: PortalGebaeude[]
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const rollen = useAuswahl('portal_rolle')
  const schluessel = ['kunden', 'portal', kontaktId, 'personen']
  const liste = useQuery({ queryKey: schluessel, queryFn: () => ladePortalPersonen(kontaktId) })
  const [e, setE] = useState(LEER)
  const [objektId, setObjektId] = useState(gebaeude[0]?.id ?? '')
  const [laeuft, setLaeuft] = useState(false)
  const bereit = !!objektId && e.nachname.trim().length > 1 && /^\S+@\S+\.\S+$/.test(e.email.trim())

  async function einladen() {
    setLaeuft(true)
    try {
      const r = await portalPersonEinladen({ objektId, ...e })
      melde(
        'ok',
        zweisprachig(r.mail ? 'kundenseite.portal.einladungBereit' : 'kundenseite.portal.personen.rolleGesetzt'),
      )
      setE(LEER)
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (s) melde('kritisch', zweisprachig(s))
      else {
        meldeFehler(f, 'kundenportal')
        melde('kritisch', zweisprachig('fachfehler.allgemein'))
      }
    } finally {
      setLaeuft(false)
      void qc.invalidateQueries({ queryKey: ['kunden', 'portal', kontaktId] })
      void qc.invalidateQueries({ queryKey: ['ausgang'] })
    }
  }

  return (
    <Fenster
      titel={t('kundenseite.portal.personen.titel')}
      beschreibung={t('kundenseite.portal.personen.text')}
      laedt={liste.isPending}
      fehler={liste.isError}
      onSchliessen={onSchliessen}
    >
      <div className="flex flex-col gap-4 text-sm">
        <ul className="flex flex-col gap-2">
          {(liste.data ?? []).length === 0 && (
            <li className="text-muted-foreground">{t('kundenseite.portal.personen.leer')}</li>
          )}
          {(liste.data ?? []).map((p) => (
            <li key={`${p.zugang_id}-${p.objekt_id}`} className="flex flex-wrap items-center gap-2">
              {p.eigen ? (
                <span className="font-medium">{p.name}</span>
              ) : (
                <a className="font-medium hover:underline" href={`#/customers?kunde=${p.kontakt_id}`}>
                  {p.name}
                </a>
              )}
              <Badge>{rollen.text(p.rolle)}</Badge>
              <Badge ton={TON[p.status]}>{t(`kundenseite.portal.stand.${p.status}`)}</Badge>
              {gebaeude.length > 1 && <span className="text-muted-foreground text-xs">{p.adresse}</span>}
            </li>
          ))}
        </ul>
        <section className="border-border flex flex-col gap-3 border-t pt-3">
          <h3 className="font-semibold">{t('kundenseite.portal.personen.neu')}</h3>
          {gebaeude.length === 0 ? (
            <p className="text-warn">{t('kundenseite.portal.personen.ohneGebaeude')}</p>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Feld id="pp-vorname" label={t('kundenseite.portal.personen.vorname')}>
                  <Input
                    id="pp-vorname"
                    value={e.vorname}
                    onChange={(x) => {
                      setE({ ...e, vorname: x.target.value })
                    }}
                  />
                </Feld>
                <Feld id="pp-nachname" label={t('kundenseite.portal.personen.nachname')} pflicht>
                  <Input
                    id="pp-nachname"
                    value={e.nachname}
                    onChange={(x) => {
                      setE({ ...e, nachname: x.target.value })
                    }}
                  />
                </Feld>
              </div>
              <Feld id="pp-email" label={t('kundenseite.portal.personen.email')} pflicht>
                <Input
                  id="pp-email"
                  type="email"
                  value={e.email}
                  onChange={(x) => {
                    setE({ ...e, email: x.target.value })
                  }}
                />
              </Feld>
              <div className="grid gap-3 sm:grid-cols-2">
                <Feld id="pp-rolle" label={t('kundenseite.portal.personen.rolle')}>
                  <Auswahl
                    id="pp-rolle"
                    value={e.rolle}
                    onValueChange={(v) => {
                      setE({ ...e, rolle: v })
                    }}
                    optionen={rollen.werte.map((w) => ({ wert: w.schluessel, text: rollen.text(w.schluessel) }))}
                  />
                </Feld>
                {gebaeude.length > 1 && (
                  <Feld id="pp-gebaeude" label={t('kundenseite.portal.gebaeude')}>
                    <Auswahl
                      id="pp-gebaeude"
                      value={objektId}
                      onValueChange={setObjektId}
                      optionen={gebaeude.map((g) => ({ wert: g.id, text: g.adresse }))}
                    />
                  </Feld>
                )}
              </div>
              <div>
                <Button variant="primary" size="sm" onClick={() => void einladen()} laedt={laeuft} disabled={!bereit}>
                  <UserPlus />
                  {t('kundenseite.portal.personen.einladen')}
                </Button>
              </div>
            </>
          )}
        </section>
      </div>
    </Fenster>
  )
}
