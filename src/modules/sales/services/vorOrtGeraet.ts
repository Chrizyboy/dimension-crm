import type { VorOrtDaten } from '../lib/vorOrt'

/**
 * Ablage des Vor-Ort-Termins im Gerät (IndexedDB): Eingaben und Fotos landen zuerst hier und gehen dann in die
 * Datenbank. So geht im Keller ohne Netz nichts verloren, auch nicht, wenn die App geschlossen wird.
 * IndexedDB statt localStorage, weil Fotos als Blob hineinpassen müssen.
 */

const NAME = 'halora-vor-ort'
let verbindung: Promise<IDBDatabase> | null = null

/** Eingaben eines Termins im Gerät; `uebertragen` = gleich wie in der Datenbank. */
export interface GeraetDaten {
  daten: VorOrtDaten
  uebertragen: boolean
}

/** Ein Foto, das noch hochgeladen werden muss. Der Pfad steht fest, damit ein zweiter Versuch nichts doppelt. */
export interface GeraetFoto {
  nr?: number
  verkaufschanceId: string
  ordner: string
  name: string
  typ: string
  pfad: string
  blob: Blob
  erstellt: string
  fehler?: string
}

function oeffne(): Promise<IDBDatabase> {
  verbindung ??= new Promise((ok, nein) => {
    const r = indexedDB.open(NAME, 1)
    r.onupgradeneeded = () => {
      r.result.createObjectStore('daten')
      r.result.createObjectStore('fotos', { keyPath: 'nr', autoIncrement: true })
    }
    r.onsuccess = () => {
      ok(r.result)
    }
    r.onerror = () => {
      verbindung = null
      nein(r.error ?? new Error('IndexedDB'))
    }
  })
  return verbindung
}

async function schritt<T>(
  speicher: 'daten' | 'fotos',
  modus: IDBTransactionMode,
  f: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await oeffne()
  return new Promise((ok, nein) => {
    const tx = db.transaction(speicher, modus)
    const r = f(tx.objectStore(speicher))
    tx.oncomplete = () => {
      ok(r.result)
    }
    tx.onerror = () => {
      nein(tx.error ?? new Error('IndexedDB'))
    }
  })
}

/** Eingaben eines Termins aus dem Gerät (undefined, wenn keine da sind). */
export const geraetDatenLesen = (id: string) =>
  schritt('daten', 'readonly', (s) => s.get(id) as IDBRequest<GeraetDaten | undefined>)

/** Eingaben im Gerät ablegen (ersetzt die alten). */
export const geraetDatenSchreiben = (id: string, wert: GeraetDaten) =>
  schritt('daten', 'readwrite', (s) => s.put(wert, id)).then(() => undefined)

/** Alle Fotos, die noch warten (alle Termine, älteste zuerst). */
export const geraetFotos = () => schritt('fotos', 'readonly', (s) => s.getAll() as IDBRequest<GeraetFoto[]>)

/** Foto in die Warteschlange legen. */
export const geraetFotoAnhaengen = (f: GeraetFoto) =>
  schritt('fotos', 'readwrite', (s) => s.add(f)).then((nr) => Number(nr))

/** Foto ersetzen (z. B. mit Fehlermeldung). */
export const geraetFotoErsetzen = (f: GeraetFoto) =>
  schritt('fotos', 'readwrite', (s) => s.put(f)).then(() => undefined)

/** Foto aus der Warteschlange nehmen, wenn es oben ist. */
export const geraetFotoEntfernen = (nr: number) =>
  schritt('fotos', 'readwrite', (s) => s.delete(nr)).then(() => undefined)
