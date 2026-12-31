import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { istNetzFehler } from '@/lib/netz'
import { meldeFehler } from '@/services/fehler'
import { netzStand, startDaten } from '../lib/vorOrtAbgleich'
import type { VorOrtDaten } from '../lib/vorOrt'
import { vorOrtDatenSenden, vorOrtFotoHochladen, vorOrtFotoPfad } from '../services/vorOrt'
import {
  geraetDatenLesen,
  geraetDatenSchreiben,
  geraetFotoAnhaengen,
  geraetFotoEntfernen,
  geraetFotoErsetzen,
  geraetFotos,
  type GeraetFoto,
} from '../services/vorOrtGeraet'
import { VERKAUF_SCHLUESSEL } from './useVerkauf'

/** Nach so vielen Millisekunden ohne Eingabe wird übertragen; im Gerät liegt jede Eingabe sofort. */
const SENDEN_NACH_MS = 1500
/** Ohne Netz alle 30 Sekunden nochmals versuchen (zusätzlich sofort, wenn das Netz zurückkommt). */
const NOCHMALS_MS = 30_000

/**
 * Vor-Ort-Termin ohne Netz: Eingaben und Fotos liegen zuerst im Gerät und gehen von selbst in die Datenbank,
 * sobald Netz da ist. Ein Funkloch verwirft nie etwas; nur eine echte Ablehnung des Servers wird Fehler.
 */
export function useVorOrtGeraet(verkaufschanceId: string, server: VorOrtDaten | null) {
  const client = useQueryClient()
  const [daten, setDaten] = useState<VorOrtDaten>(server ?? {})
  const [bereit, setBereit] = useState(false)
  const [datenOffen, setDatenOffen] = useState(false)
  const [fotos, setFotos] = useState<GeraetFoto[]>([])
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine)
  const [sendet, setSendet] = useState(false)
  const [datenFehler, setDatenFehler] = useState(false)
  const laeuft = useRef(false)
  const aktuell = useRef<VorOrtDaten>(daten)

  const fotosLaden = useCallback(async () => {
    const alle = await geraetFotos()
    setFotos(alle.filter((f) => f.verkaufschanceId === verkaufschanceId))
  }, [verkaufschanceId])

  const senden = useCallback(async () => {
    if (laeuft.current) return
    laeuft.current = true
    setSendet(true)
    let etwasOben = false
    try {
      const gespeichert = await geraetDatenLesen(verkaufschanceId)
      if (gespeichert && !gespeichert.uebertragen) {
        await vorOrtDatenSenden(verkaufschanceId, gespeichert.daten)
        // Nur als übertragen merken, wenn inzwischen nichts Neueres eingegeben wurde.
        if (aktuell.current.geaendert === gespeichert.daten.geaendert) {
          await geraetDatenSchreiben(verkaufschanceId, { daten: gespeichert.daten, uebertragen: true })
          setDatenOffen(false)
        }
        setDatenFehler(false)
        etwasOben = true
      }
      for (const f of (await geraetFotos()).filter((x) => x.verkaufschanceId === verkaufschanceId)) {
        try {
          await vorOrtFotoHochladen(f)
          if (f.nr !== undefined) await geraetFotoEntfernen(f.nr)
          etwasOben = true
        } catch (fehler) {
          if (istNetzFehler(fehler)) throw fehler
          meldeFehler(fehler, 'vor-ort-foto')
          await geraetFotoErsetzen({ ...f, fehler: fehler instanceof Error ? fehler.message : 'Fehler' })
        }
      }
    } catch (fehler) {
      if (!istNetzFehler(fehler)) {
        meldeFehler(fehler, 'vor-ort')
        setDatenFehler(true)
      }
    } finally {
      laeuft.current = false
      setSendet(false)
      await fotosLaden()
      if (etwasOben) void client.invalidateQueries({ queryKey: VERKAUF_SCHLUESSEL })
    }
  }, [client, fotosLaden, verkaufschanceId])

  // Beim Öffnen: Kopie im Gerät gegen die Datenbank abwägen, wartende Fotos zählen und gleich senden.
  useEffect(() => {
    const lauf = { weg: false }
    void (async () => {
      try {
        const start = startDaten(await geraetDatenLesen(verkaufschanceId), server)
        if (lauf.weg) return
        aktuell.current = start.daten
        setDaten(start.daten)
        setDatenOffen(start.offen)
        await fotosLaden()
      } catch (f) {
        meldeFehler(f, 'vor-ort-geraet')
      } finally {
        if (!lauf.weg) setBereit(true)
      }
      void senden()
    })()
    return () => {
      lauf.weg = true
    }
    // Nur beim Öffnen des Termins; spätere Server-Stände überschreiben die Eingaben nicht.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verkaufschanceId])

  useEffect(() => {
    const an = () => {
      setOnline(true)
      void senden()
    }
    const aus = () => {
      setOnline(false)
    }
    window.addEventListener('online', an)
    window.addEventListener('offline', aus)
    const zeit = window.setInterval(() => void senden(), NOCHMALS_MS)
    return () => {
      window.removeEventListener('online', an)
      window.removeEventListener('offline', aus)
      window.clearInterval(zeit)
    }
  }, [senden])

  useEffect(() => {
    if (!datenOffen) return
    const zeit = window.setTimeout(() => void senden(), SENDEN_NACH_MS)
    return () => {
      window.clearTimeout(zeit)
    }
  }, [daten, datenOffen, senden])

  /** Neue Eingaben: sofort ins Gerät, kurz danach in die Datenbank (Promise erfüllt, wenn im Gerät). */
  const aendern = useCallback(
    (neu: VorOrtDaten) => {
      const mit = { ...neu, geaendert: new Date().toISOString() }
      aktuell.current = mit
      setDaten(mit)
      setDatenOffen(true)
      return geraetDatenSchreiben(verkaufschanceId, { daten: mit, uebertragen: false }).catch((f: unknown) => {
        meldeFehler(f, 'vor-ort-geraet')
      })
    },
    [verkaufschanceId],
  )

  /** Fotos ins Gerät legen und senden; zählen sofort für die Checkliste. */
  const fotoHinzu = useCallback(
    async (ordner: string, dateien: readonly File[]) => {
      for (const datei of dateien) {
        await geraetFotoAnhaengen({
          verkaufschanceId,
          ordner,
          name: datei.name || ordner,
          typ: datei.type || 'image/jpeg',
          pfad: vorOrtFotoPfad(verkaufschanceId, ordner, datei.name || 'foto.jpg'),
          blob: datei,
          erstellt: new Date().toISOString(),
        })
      }
      await fotosLaden()
      void senden()
    },
    [fotosLaden, senden, verkaufschanceId],
  )

  const fehler = fotos.filter((f) => f.fehler).length + (datenFehler ? 1 : 0)
  return {
    daten,
    bereit,
    aendern,
    fotoHinzu,
    /** Ordner der Fotos, die noch im Gerät warten (zählen wie hochgeladene). */
    wartendeOrdner: fotos.map((f) => f.ordner),
    wartend: fotos.length,
    fehler,
    sendet,
    netz: netzStand({ online, datenOffen, fotos: fotos.length, fehler }),
    jetztSenden: senden,
  }
}
