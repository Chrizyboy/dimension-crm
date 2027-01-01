import type { TFunction } from 'i18next'

/**
 * Anrede der Kunden-Mail mit Namen («Guten Tag Anna Muster» / «Bonjour Anna Muster,»), ohne Namen die kurze Form.
 * Warum: die Prüfung 01.01.2027 fand Offert-Mails nur mit «Guten Tag», obwohl der Name bekannt ist.
 */
export function mailAnrede(t: TFunction, name: string | null | undefined): string {
  const n = name?.trim()
  return n && n !== '–' ? t('mail.anrede.mitName', { name: n }) : t('mail.anrede.ohneName')
}
