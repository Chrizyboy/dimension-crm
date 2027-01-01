import { z } from 'zod'

/**
 * Prüfregeln (Zod) für Formulare des Moduls «Baustelle & Rapporte». Fehlertexte sind i18n-Schlüssel;
 * die Datenbank prüft dasselbe noch einmal (`zeit_speichern`).
 */
const minuten = (uhr: string) => Number(uhr.slice(0, 2)) * 60 + Number(uhr.slice(3, 5))

/**
 * Zeit von Hand: wie `zeit_speichern` in der Datenbank (Prüfung 1.1.2027): Pause kürzer als die Zeit, höchstens
 * 14 Stunden, nicht in der Zukunft (nur wenn die Zeit neu ist oder geändert wurde; `jetzt` in Schweizer Zeit).
 */
export const zeitSchemaFuer = (jetzt: { datum: string; zeit: string } | null) =>
  z
    .object({
      datum: z.iso.date('baustelle.pruefung.datum'),
      start: z.string().regex(/^\d{2}:\d{2}$/, 'baustelle.pruefung.uhrzeit'),
      stopp: z.string().regex(/^\d{2}:\d{2}$/, 'baustelle.pruefung.uhrzeit'),
      pause_min: z.number().int().min(0, 'baustelle.pruefung.pause').max(600, 'baustelle.pruefung.pause'),
    })
    .superRefine((w, ctx) => {
      if (!/^\d{2}:\d{2}$/.test(w.start) || !/^\d{2}:\d{2}$/.test(w.stopp)) return
      const dauer = minuten(w.stopp) - minuten(w.start)
      if (dauer <= 0) ctx.addIssue({ code: 'custom', message: 'baustelle.pruefung.stoppVorStart', path: ['stopp'] })
      else if (w.pause_min >= dauer)
        ctx.addIssue({ code: 'custom', message: 'baustelle.pruefung.pauseZuLang', path: ['pause_min'] })
      else if (dauer - w.pause_min > 14 * 60)
        ctx.addIssue({ code: 'custom', message: 'baustelle.pruefung.zuLang', path: ['stopp'] })
      // 10 Minuten Spielraum wie in der Datenbank.
      // Beginn oder Ende (TEAM-03: ein Ende in der Zukunft zählte mit der nächsten gestempelten Zeit doppelt).
      if (jetzt && (w.datum > jetzt.datum || (w.datum === jetzt.datum && minuten(w.stopp) > minuten(jetzt.zeit) + 10)))
        ctx.addIssue({ code: 'custom', message: 'baustelle.pruefung.zukunft', path: ['start'] })
    })
