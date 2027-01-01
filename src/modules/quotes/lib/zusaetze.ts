/**
 * Varianten A/B und die automatische Gewinnchance sind ausgeblendet (Chris 27.11.2026: «Alle drei ausblenden», nie
 * besprochen). Die Chance gilt nur noch, wenn jemand sie von Hand einträgt. Die Freigabe bei Rabatt/Marge ist über
 * `einstellungen.offerten.freigabe.aktiv` ausgeschaltet. Code und Daten bleiben; mit `true` kommt alles zurück.
 */
export const OFFERTEN_ZUSAETZE: boolean = false

/**
 * Varianten A/B/C einer Offerte sind wieder sichtbar (Chris 1.1.2027: «Eine Offerte, bis drei Varianten», für
 * Richtofferte und Eturnity-Offerte). Die Gewinnchance bleibt mit `OFFERTEN_ZUSAETZE` ausgeblendet.
 */
export const VARIANTEN: boolean = true
