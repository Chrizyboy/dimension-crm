import { useQuery } from '@tanstack/react-query'
import { UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { formatDatum } from '@/lib/format'
import { zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import {
  istAbgeschlossen,
  ladeUnterzeichnerKandidaten,
  unterzeichner,
  unterzeichnerEntfernen,
  unterzeichnerSetzen,
  type PortalFassung,
} from '@/services/portalFassungen'

/**
 * Wer eine Fassung unterzeichnen muss oder unterzeichnet hat. Mit `kontaktId` (Werkvertrag) lässt sich bei der
 * gültigen Fassung eine weitere Person eintragen, die schon Zugang zum Gebäude hat, und eine offene wieder
 * herausnehmen. Abgeschlossen ist der Vertrag erst, wenn alle Eingetragenen unterzeichnet haben; darum bleibt
 * immer mindestens eine Person stehen.
 */
export function Unterzeichner({
  f,
  kontaktId,
  laeuft,
  aus,
}: {
  f: PortalFassung
  kontaktId?: string | undefined
  laeuft: boolean
  aus: (aktion: () => Promise<void>) => Promise<void>
}) {
  const { t } = useTranslation()
  const [offen, setOffen] = useState(false)
  const [wahl, setWahl] = useState('')
  const alle = unterzeichner(f)
  const aenderbar = Boolean(kontaktId) && !f.zurueckgezogen_am && alle.length > 0 && !istAbgeschlossen(f)
  const kandidaten = useQuery({
    queryKey: ['portal', 'unterzeichner', kontaktId],
    queryFn: () => ladeUnterzeichnerKandidaten(kontaktId ?? ''),
    enabled: aenderbar && offen,
  })
  const frei = (kandidaten.data ?? []).filter((k) => !alle.some((u) => u.zugang_id === k.zugang_id))
  if (f.zurueckgezogen_am || alle.length === 0) return null

  return (
    <>
      <ul className="text-xs">
        {alle.map((u) => (
          <li
            key={u.id}
            className={`flex flex-wrap items-center gap-1 ${u.status === 'unterzeichnet' ? 'text-ok' : 'text-muted-foreground'}`}
          >
            {u.status === 'unterzeichnet' && u.unterzeichnet_am
              ? t('portalFassung.unterzeichnetAm', {
                  name: u.name,
                  datum: formatDatum(u.unterzeichnet_am),
                  weg: t(`portalFassung.weg.${u.weg === 'papier' ? 'papier' : 'portal'}`),
                })
              : t('portalFassung.unterschriftOffen', { name: u.name })}
            {aenderbar && u.status === 'offen' && alle.length > 1 && (
              <Button
                size="sm"
                variant="ghost"
                disabled={laeuft}
                aria-label={t('portalFassung.unterzeichnerEntfernen', { name: u.name })}
                onClick={() =>
                  void aus(async () => {
                    await unterzeichnerEntfernen(u.id)
                    melde('ok', zweisprachig('portalFassung.unterzeichnerEntfernt', { name: u.name }))
                  })
                }
              >
                <X />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {aenderbar && (
        <div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setWahl('')
              setOffen(true)
            }}
          >
            <UserPlus />
            {t('portalFassung.unterzeichnerDazu')}
          </Button>
        </div>
      )}
      {offen && (
        <Dialog
          open
          onOpenChange={(o) => {
            if (!o) setOffen(false)
          }}
        >
          <DialogInhalt
            titel={t('portalFassung.unterzeichnerDazu')}
            beschreibung={t('portalFassung.unterzeichnerText')}
            fuss={
              <>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setOffen(false)
                  }}
                >
                  {t('allgemein.abbrechen')}
                </Button>
                <Button
                  variant="primary"
                  laedt={laeuft}
                  disabled={!wahl}
                  onClick={() =>
                    void aus(async () => {
                      await unterzeichnerSetzen(f.id, wahl)
                      setOffen(false)
                      melde('ok', zweisprachig('portalFassung.unterzeichnerGesetzt'))
                    })
                  }
                >
                  {t('portalFassung.unterzeichnerEintragen')}
                </Button>
              </>
            }
          >
            <div className="flex flex-col gap-2 text-sm">
              {kandidaten.isError && (
                <p role="alert" className="text-bad">
                  {t('fachfehler.allgemein')}
                </p>
              )}
              {kandidaten.isSuccess && frei.length === 0 && <p>{t('portalFassung.unterzeichnerKeine')}</p>}
              {frei.length > 0 && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-muted-foreground pb-1 text-xs">{t('portalFassung.unterzeichnerWer')}</legend>
                  {frei.map((k) => (
                    <label key={k.zugang_id} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="portal-unterzeichner"
                        value={k.zugang_id}
                        checked={wahl === k.zugang_id}
                        onChange={() => {
                          setWahl(k.zugang_id)
                        }}
                      />
                      {k.name}
                    </label>
                  ))}
                </fieldset>
              )}
            </div>
          </DialogInhalt>
        </Dialog>
      )}
    </>
  )
}
