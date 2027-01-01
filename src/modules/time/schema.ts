import { z } from 'zod'

/**
 * Prüfregeln (Zod) für Formulare des Moduls «Zeiterfassung». Die Fehlertexte sind i18n-Schlüssel.
 * Dieselben Regeln prüft die Datenbank noch einmal (abwesenheit_speichern, zeit_speichern).
 */
const datum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'zeit.fehler.datum')
const uhrzeit = z.string().regex(/^\d{2}:\d{2}$/, 'zeit.fehler.uhrzeit')

/** Abwesenheit: Art, Zeitraum (bis nicht vor von), halber Tag, Bemerkung. */
export const abwesenheitSchema = z
  .object({
    person_id: z.string().min(1, 'zeit.fehler.person'),
    art: z.string().min(1, 'zeit.fehler.art'),
    von: datum,
    bis: datum,
    halbtag: z.boolean(),
    bemerkung: z.string().max(500),
  })
  .refine((a) => a.bis >= a.von, { message: 'zeit.fehler.bisVorVon', path: ['bis'] })

/** Minuten seit Mitternacht aus «HH:MM». */
const minutenVon = (uhr: string) => Number(uhr.slice(0, 2)) * 60 + Number(uhr.slice(3, 5))

/** Längste Zeit an einem Stück (ohne Pause): 14 Stunden, wie der Tageszeitraum im Arbeitsgesetz. */
export const ZEIT_MAX_MIN = 14 * 60

/**
 * Zeit nachtragen: Tag (nicht in der Zukunft, `heute` als «JJJJ-MM-TT»), von–bis (über Mitternacht nicht), Pause
 * kürzer als die Zeit, höchstens 14 Stunden, interner Posten. Mit `uhrJetzt` («HH:MM») auch heute nicht später als
 * jetzt + 10 Minuten, Beginn und Ende (wie `zeit_speichern`; nur übergeben, wenn die Zeit neu ist oder geändert wurde).
 */
export const zeitSchemaFuer = (heute: string, uhrJetzt: string | null = null) =>
  z
    .object({
      tag: datum,
      von: uhrzeit,
      bis: uhrzeit,
      pause_min: z.number().int().min(0, 'zeit.fehler.pause').max(600, 'zeit.fehler.pause'),
      intern: z.string().min(1, 'zeit.fehler.posten'),
      notiz: z.string().max(500),
    })
    .superRefine((w, ctx) => {
      if (w.tag > heute) ctx.addIssue({ code: 'custom', message: 'zeit.fehler.zukunft', path: ['tag'] })
      if (!/^\d{2}:\d{2}$/.test(w.von) || !/^\d{2}:\d{2}$/.test(w.bis)) return
      if (uhrJetzt && w.tag === heute && minutenVon(w.von) > minutenVon(uhrJetzt) + 10)
        ctx.addIssue({ code: 'custom', message: 'zeit.fehler.startZukunft', path: ['tag'] })
      else if (uhrJetzt && w.tag === heute && minutenVon(w.bis) > minutenVon(uhrJetzt) + 10)
        ctx.addIssue({ code: 'custom', message: 'zeit.fehler.endeZukunft', path: ['tag'] })
      const dauer = minutenVon(w.bis) - minutenVon(w.von)
      if (dauer <= 0) ctx.addIssue({ code: 'custom', message: 'zeit.fehler.bisVorVon', path: ['bis'] })
      else if (w.pause_min >= dauer)
        ctx.addIssue({ code: 'custom', message: 'zeit.fehler.pauseZuLang', path: ['pause_min'] })
      else if (dauer - w.pause_min > ZEIT_MAX_MIN)
        ctx.addIssue({ code: 'custom', message: 'zeit.fehler.zuLang', path: ['bis'] })
    })
