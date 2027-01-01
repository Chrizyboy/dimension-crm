import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ladeFreigabeNamen, type FreigabeNamen } from '../services/rechnungen'

/**
 * Namen der Freigebenden als Text («Anna Admin oder Mario Montage»). Ohne Cloud-Update fehlt die Funktion; dann
 * gibt `namen` null zurück und die Texte fallen auf die allgemeine Form zurück.
 */
export function useFreigabeNamen() {
  const { i18n } = useTranslation()
  const abfrage = useQuery({ queryKey: ['rechnungen', 'freigabe-namen'], queryFn: ladeFreigabeNamen, retry: false })
  const namen = (art: keyof FreigabeNamen): string | null => {
    const liste = abfrage.data?.[art]
    if (!liste?.length) return null
    return new Intl.ListFormat(i18n.language === 'fr' ? 'fr-CH' : 'de-CH', { type: 'disjunction' }).format(liste)
  }
  return { namen, geladen: abfrage.isSuccess }
}
