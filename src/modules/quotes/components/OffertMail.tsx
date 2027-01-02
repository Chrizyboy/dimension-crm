import { useQuery } from '@tanstack/react-query'
import { MailDialog } from '@/components/shared/MailDialog'
import i18n from '@/i18n'
import { mailAnrede } from '@/lib/mailAnrede'
import { useAnmeldung } from '@/stores/anmeldung'
import { useMandat } from '@/stores/mandat'
import { useTranslation } from 'react-i18next'
import { richtofferteText } from '../lib/offertMail'
import { ladeRichtwerte } from '../services/offerten'
import type { Offerte } from '../types'
import { kundenSprache } from '@/stores/sprachen'

/**
 * Mail zur Offerte (Chris 1.1.2027: «sinnvoll geschickt»). Eine Richtofferte bekommt den Text nach der Vorgabe
 * «Richtofferten Halora», Abschnitt 8: Dank, Satz zu Halora, Investition und Bandbreite wie im PDF, nächster Schritt
 * Termin vor Ort ab Datum. Den Halora-Rahmen mit Foto und Kundenportal setzt erst der Versand darum.
 */
export function OffertMail({
  o,
  dokumente,
  onSchliessen,
}: {
  o: Offerte
  dokumente: { id: string; name: string }[]
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const ich = useAnmeldung((z) => z.ich)
  const mandant = useMandat((z) => z.aktiv)
  const werte = useQuery({
    queryKey: ['offerte-richtwerte', o.id],
    queryFn: () => ladeRichtwerte(o.id),
    enabled: o.richtofferte,
  })
  if (o.richtofferte && werte.isPending) return null
  const sprache = kundenSprache(o.sprache)
  const tk = i18n.getFixedT(sprache)
  const anrede = mailAnrede(tk, o.name)
  const absender = ich?.name ?? ''
  return (
    <MailDialog
      titel={t('mail.offerteTitel', { nummer: o.nummer })}
      vorlage={{
        an: o.email ?? '',
        betreff: tk(o.richtofferte ? 'mail.richtofferte.betreff' : 'mail.offerte.betreff', { nummer: o.nummer }),
        text: o.richtofferte
          ? richtofferteText(tk, { anrede, absender, halora: mandant === 'halora', werte: werte.data ?? null })
          : tk('mail.offerte.text', { anrede, absender, nummer: o.nummer }),
        sprache,
        art: 'offerte',
        kontakt_id: o.kontaktId,
        offerte_id: o.id,
        ...(o.verkaufschanceId ? { verkaufschance_id: o.verkaufschanceId } : {}),
      }}
      dateien={offertAnhaenge(dokumente)}
      anhangPflicht={t('offerten.akte.mailOhnePdf')}
      anhangNurPdf
      onSchliessen={onSchliessen}
    />
  )
}

function offertAnhaenge(dokumente: { id: string; name: string }[]) {
  const pdf = dokumente.find((d) => /\.pdf$/i.test(d.name))
  return dokumente.map((d) => ({ id: d.id, name: d.name, vorgewaehlt: d.id === pdf?.id }))
}
