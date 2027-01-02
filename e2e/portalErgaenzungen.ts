import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, zustand } from './portalHilfen'

// Kundenportal: eigene Uploads ansehen und zurückziehen, Foto zur Störungsmeldung, Rückfrage auf eine Antwort,
// Inbetriebnahme-Protokoll
// (Chris, 1.1.2027, Entscheid 0086). Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

const PDF = { name: 'Strom 2026.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 erfunden') }
const foto = (name: string) => ({
  name,
  mimeType: 'image/jpeg',
  buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]),
})

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function ergaenzungenTests() {
  test.describe('Kundenportal: eigene Uploads, Foto zur Störung, Rückfrage', () => {
    test.use({ viewport: { width: 390, height: 844 } })
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/zuruecksetzen`)
    })

    test('Eigene Datei ansehen und zurückziehen: erst nach Rückfrage, danach steht sie nicht mehr da', async ({
      page,
    }) => {
      await anmelden(page)
      await page.goto('/#unterlagen')
      await page.getByLabel('Stromrechnung wählen').setInputFiles(PDF)
      const zeile = page.locator('.angekommen li')
      await expect(zeile).toHaveCount(1)
      // Ansehen öffnet die Datei in einem neuen Fenster, das Portal bleibt stehen.
      const fenster = page.waitForEvent('popup')
      await zeile.getByRole('button', { name: 'Ansehen' }).click()
      await (await fenster).close()
      expect((await zustand()).zaehler.uploadGeoeffnet).toBe(1)
      // Zurückziehen fragt nach. «Abbrechen» ändert nichts.
      await zeile.getByRole('button', { name: 'Zurückziehen', exact: true }).click()
      await expect(zeile.getByText('Diese Datei zurückziehen?')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      await zeile.getByRole('button', { name: 'Abbrechen' }).click()
      await expect(zeile.getByText('Diese Datei zurückziehen?')).toBeHidden()
      expect((await zustand()).zaehler.zurueckgezogen).toBe(0)
      await zeile.getByRole('button', { name: 'Zurückziehen', exact: true }).click()
      await zeile.getByRole('button', { name: 'Ja, zurückziehen' }).click()
      await expect(page.locator('#u-zurueck')).toHaveText('Die Datei ist zurückgezogen.')
      await expect(page.locator('.angekommen li')).toHaveCount(0)
      expect((await zustand()).zaehler.zurueckgezogen).toBe(1)
      // Nach dem Neuladen bleibt sie weg.
      await page.reload()
      await expect(page.getByText('Strom 2026.pdf')).toHaveCount(0)
    })

    test('Störung mit Foto: die Meldung kommt an, das Foto hängt daran und steht bei den eigenen Dateien', async ({
      page,
    }) => {
      await anmelden(page)
      await page.goto('/#hilfe')
      // Fotos gibt es nur bei Störung und Mangel.
      await expect(page.getByText('Fotos dazu (freiwillig)')).toBeHidden()
      await page.getByLabel('Störung melden').check()
      await expect(page.getByText('Fotos dazu (freiwillig)')).toBeVisible()
      await expect(page.getByText(/Höchstens 3 Fotos, je bis 15 MB\./)).toBeVisible()
      await page.getByLabel('Foto wählen').setInputFiles([foto('Anzeige.jpg'), PDF])
      // Die Meldung nennt die Datei, die nicht dabei ist (Nachprüfung 2.1.2027).
      await expect(page.getByText('Strom 2026.pdf: Bitte wählen Sie ein Foto (JPG, PNG oder WebP).')).toBeVisible()
      await page.getByLabel('Foto wählen').setInputFiles([foto('a.jpg'), foto('b.jpg'), foto('c.jpg')])
      await expect(page.getByText('Mehr als 3 Fotos nimmt eine Meldung nicht.')).toBeVisible()
      await expect(page.locator('.fotos .dateien li')).toHaveCount(3)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      await page.locator('.fotos .dateien li', { hasText: 'b.jpg' }).getByRole('button', { name: 'Entfernen' }).click()
      await expect(page.locator('.fotos .dateien li')).toHaveCount(2)
      // Noch ist nichts unterwegs: Fotos gehen erst mit der Meldung.
      expect((await zustand()).zaehler.uploads).toBe(0)
      await page.getByLabel('Was stellen Sie fest?').fill('Der Wechselrichter zeigt Fehler 2032.')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.locator('#a-dank')).toContainText('Ihre Meldung hat die Nummer S-2027-001.')
      await expect(page.locator('#a-dank')).toContainText('2 Fotos sind dabei.')
      expect((await zustand()).zaehler).toMatchObject({ vorgaenge: 1, dokumente: 2, anhaenge: 2 })
      await expect(page.locator('.meldungsliste li')).toContainText('Fotos: Anzeige.jpg, a.jpg')
      // Die Fotos stehen auch bei den eigenen Dateien, mit dem Hinweis, wozu sie gehören.
      await page.goto('/#unterlagen')
      await expect(page.locator('.angekommen li')).toHaveCount(2)
      await expect(page.locator('.angekommen li').first()).toContainText('zu Ihrer Meldung')
    })

    test('Störung mit Foto im Funkloch: die Meldung gilt, der Dank sagt, dass das Foto fehlt', async ({ page }) => {
      await anmelden(page)
      await page.goto('/#hilfe/stoerung')
      await page.getByLabel('Foto wählen').setInputFiles(foto('Anzeige.jpg'))
      await page.route('**/api/hochladen', (weg) => weg.abort('connectionfailed'))
      await page.getByLabel('Was stellen Sie fest?').fill('Die Anlage liefert nichts.')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.locator('#a-dank')).toContainText('Ihre Meldung hat die Nummer S-2027-001.')
      await expect(page.locator('#a-dank')).toContainText(
        'Ein Foto konnte nicht gesendet werden. Sie können es unter «Unterlagen» nachreichen.',
      )
      expect((await zustand()).zaehler).toMatchObject({ vorgaenge: 1, anhaenge: 0 })
    })

    test('Rückfrage auf eine Antwort: bleibt beim Thema, nur eine aufs Mal, nach der Antwort wieder möglich', async ({
      page,
    }) => {
      await anmelden(page)
      await page.goto('/#hilfe')
      await page.getByLabel('Ihre Nachricht').fill('Ist der Speicher im Preis inbegriffen?')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.locator('#a-dank')).toBeVisible()
      // Ohne Antwort gibt es nichts zurückzufragen.
      await expect(page.getByRole('button', { name: 'Rückfrage stellen' })).toHaveCount(0)
      await fetch(`${ATTRAPPE}/antworten`)
      await page.reload()
      const thema = page.locator('.meldungsliste > li')
      await thema.getByRole('button', { name: 'Rückfrage stellen' }).click()
      await expect(page.getByLabel('Ihre Rückfrage')).toBeFocused()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      await thema.getByRole('button', { name: 'Rückfrage senden' }).click()
      await expect(thema.getByText('Bitte schreiben Sie uns kurz, worum es geht.')).toBeVisible()
      await page.getByLabel('Ihre Rückfrage').fill('Auch der Notstrom?')
      await thema.getByRole('button', { name: 'Rückfrage senden' }).dblclick()
      await expect(
        thema.getByText(/Ihre Rückfrage ist angekommen\. Wir melden uns bis spätestens Montag, 25\. Januar/),
      ).toBeVisible()
      expect((await zustand()).zaehler).toMatchObject({ vorgaenge: 2 })
      // Ein Thema, nicht zwei Einträge: Die Rückfrage steht unter der ersten Antwort, der Stand ist wieder offen.
      await expect(thema).toHaveCount(1)
      await expect(thema.locator('.folge')).toContainText('Auch der Notstrom?')
      // Der zugesagte Tag steht einmal da (im Dank), nicht zweimal untereinander; nach dem Neuladen bei der Rückfrage.
      await expect(thema.getByText(/Wir melden uns bis spätestens Montag, 25\. Januar/)).toHaveCount(1)
      await page.reload()
      await expect(thema.locator('.folge')).toContainText('Wir melden uns bis spätestens Montag, 25. Januar.')
      await expect(thema).toContainText('bei uns eingegangen')
      await expect(page.getByRole('button', { name: 'Rückfrage stellen' })).toHaveCount(0)
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      // Halora antwortet auf die Rückfrage: Jetzt lässt sich wieder zurückfragen.
      await fetch(`${ATTRAPPE}/antworten`)
      await page.reload()
      await expect(thema.locator('.folge .antwort')).toContainText('Antwort von Loris Pisciotta')
      await expect(thema.getByRole('button', { name: 'Rückfrage stellen' })).toBeVisible()
    })

    test('Inbetriebnahme-Protokoll: steht nach der Freigabe unter «Unterlagen» und bei der Anlage, vorher und danach nicht', async ({
      page,
    }) => {
      await anmelden(page)
      await page.goto('/#unterlagen')
      // Vor der Inbetriebnahme gibt es kein Protokoll.
      await expect(page.getByRole('heading', { name: 'Inbetriebnahme', exact: true })).toHaveCount(0)
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await page.reload()
      const karte = page.locator('section.karte', {
        has: page.getByRole('heading', { name: 'Inbetriebnahme', exact: true }),
      })
      await expect(karte.getByText('Inbetriebnahme-Protokoll R0042')).toBeVisible()
      await expect(karte.getByText('Inbetriebnahme vom 24.03.2027')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      const fenster = page.waitForEvent('popup')
      await karte.getByRole('button', { name: 'Öffnen' }).click()
      await (await fenster).close()
      expect((await zustand()).zaehler.protokollGeoeffnet).toBe(1)
      // Auch bei der Anlage, dort mit eigenem Namen.
      await page.goto('/#anlage')
      const zweites = page.waitForEvent('popup')
      await page.getByRole('button', { name: 'Protokoll öffnen' }).click()
      await (await zweites).close()
      expect((await zustand()).zaehler.protokollGeoeffnet).toBe(2)
      // Zieht Halora das Protokoll zurück, während die Seite offen ist, sagt der Knopf das, statt nichts zu tun.
      await fetch(`${ATTRAPPE}/protokoll-weg`)
      await page.getByRole('button', { name: 'Protokoll öffnen' }).click()
      await expect(
        page.getByText('Dieses Dokument ist nicht mehr verfügbar. Bitte laden Sie die Seite neu.'),
      ).toBeVisible()
      await page.reload()
      await expect(page.getByRole('button', { name: 'Protokoll öffnen' })).toHaveCount(0)
      await page.goto('/#unterlagen')
      await expect(page.getByRole('heading', { name: 'Inbetriebnahme', exact: true })).toHaveCount(0)
    })

    test('Offene Punkte im Projekt: Vorbehalte aus der Abnahme und eigene Meldungen stehen da, Erledigtes als erledigt', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await anmelden(page)
      await page.goto('/#projekt')
      // Ohne Punkte gibt es die Karte nicht.
      await expect(page.getByRole('heading', { name: 'Ihr Projekt', level: 1 })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Offene Punkte', exact: true })).toHaveCount(0)
      await fetch(`${ATTRAPPE}/maengel`)
      await page.reload()
      const karte = page.locator('section.karte', {
        has: page.getByRole('heading', { name: 'Offene Punkte', exact: true }),
      })
      await expect(karte.getByText(/^3 Punkte sind bei Ihrem Projekt noch offen\./)).toBeVisible()
      await expect(karte.locator('.zeilen li')).toHaveCount(4)
      const abnahme = karte.locator('.zeilen li', { hasText: 'Abdeckung am Kabelkanal fehlt' })
      await expect(abnahme.getByText('Bei der Abnahme festgehalten am 24.03.2027')).toBeVisible()
      await expect(abnahme.getByText('Offen', { exact: true })).toBeVisible()
      await expect(
        karte
          .locator('.zeilen li', { hasText: 'Der Wechselrichter hat vorne einen Kratzer.' })
          .getByText('Von Ihnen gemeldet am 26.03.2027 · Service-Fall S-2027-0007'),
      ).toBeVisible()
      // Am Telefon gemeldet: kein Wortlaut von uns, nur dass es den Punkt gibt.
      await expect(
        karte
          .locator('.zeilen li', { hasText: 'Gemeldeter Mangel' })
          .getByText('Gemeldet am 27.03.2027 · Service-Fall S-2027-0008'),
      ).toBeVisible()
      await expect(
        karte.locator('.zeilen li', { hasText: 'Beschriftung im Tableau' }).getByText('Erledigt am 29.03.2027'),
      ).toBeVisible()
      // Die offenen Punkte stehen vor dem Weg, nicht darunter.
      const oben = (await karte.boundingBox())?.y ?? 0
      const weg = (await page.locator('section.karte.weg').boundingBox())?.y ?? 0
      expect(oben).toBeLessThan(weg)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      await page.setViewportSize({ width: 390, height: 844 })
      await expect(abnahme).toBeVisible()
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      // Ist alles erledigt, sagt die Karte das und heisst nicht mehr «Offene Punkte».
      await fetch(`${ATTRAPPE}/maengel-erledigt`)
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Punkte aus der Abnahme', exact: true })).toBeVisible()
      await expect(page.getByText('Alle Punkte sind erledigt.')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Offene Punkte', exact: true })).toHaveCount(0)
    })

    test('Von Hand erfasster Punkt mit Häkchen «für Kunde» steht mit Wortlaut und Herkunft da', async ({ page }) => {
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await fetch(`${ATTRAPPE}/maengel`)
      await fetch(`${ATTRAPPE}/maengel-hand`)
      await anmelden(page)
      await page.goto('/#projekt')
      const karte = page.locator('section.karte', {
        has: page.getByRole('heading', { name: 'Offene Punkte', exact: true }),
      })
      await expect(karte.getByText(/^4 Punkte sind bei Ihrem Projekt noch offen\./)).toBeVisible()
      const hand = karte.locator('.zeilen li', { hasText: 'Blende am Wechselrichter liefern wir nach' })
      await expect(hand.getByText('Von uns festgehalten am 25.03.2027')).toBeVisible()
      await expect(hand.getByText('Offen', { exact: true })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      // Alles erledigt, aber nicht alles aus der Abnahme: die Karte heisst dann nicht «Punkte aus der Abnahme».
      await fetch(`${ATTRAPPE}/maengel-erledigt`)
      await fetch(`${ATTRAPPE}/maengel-hand-erledigt`)
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Erledigte Punkte', exact: true })).toBeVisible()
      await expect(
        page
          .locator('.zeilen li', { hasText: 'Blende am Wechselrichter liefern wir nach' })
          .getByText('Erledigt am 30.03.2027'),
      ).toBeVisible()
    })

    test('Französisch: Ansehen, Retirer und die question complémentaire in der Sprache der Kundin', async ({
      page,
    }) => {
      await anmelden(page)
      await page.goto('/#hilfe')
      await page.getByLabel('Ihre Nachricht').fill('Ist der Speicher im Preis inbegriffen?')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.locator('#a-dank')).toBeVisible()
      await fetch(`${ATTRAPPE}/antworten`)
      await page.goto('/#unterlagen')
      await page.getByLabel('Stromrechnung wählen').setInputFiles(PDF)
      await expect(page.locator('.angekommen li')).toHaveCount(1)
      await page.goto('/#zugang')
      await page.getByLabel('Français').check()
      await page.goto('/#unterlagen')
      await expect(page.getByRole('button', { name: 'Voir' })).toBeVisible()
      await page.getByRole('button', { name: 'Retirer', exact: true }).click()
      await expect(
        page.getByText('Retirer ce fichier ? Il n’apparaîtra plus ici et nous ne l’utiliserons plus.'),
      ).toBeVisible()
      await page.getByRole('button', { name: 'Annuler' }).click()
      await page.goto('/#hilfe')
      await expect(page.getByRole('button', { name: 'Poser une question complémentaire' })).toBeVisible()
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await page.goto('/#unterlagen')
      await page.reload()
      await expect(page.getByText('Procès-verbal de mise en service R0042')).toBeVisible()
      await expect(page.getByText('Mise en service du 24.03.2027')).toBeVisible()
      await fetch(`${ATTRAPPE}/maengel`)
      await page.goto('/#projekt')
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Points en suspens', exact: true })).toBeVisible()
      await expect(page.getByText('Consigné lors de la réception le 24.03.2027').first()).toBeVisible()
      await expect(page.getByText('Signalé par vous le 26.03.2027 · Cas de service S-2027-0007')).toBeVisible()
      await expect(page.getByText('Défaut signalé')).toBeVisible()
      await expect(page.getByText('Réglé le 29.03.2027')).toBeVisible()
    })
  })
}
