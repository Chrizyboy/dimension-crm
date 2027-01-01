import AxeBuilder from '@axe-core/playwright'
import { devices, expect, test, type Page } from '@playwright/test'
import { anmelden, brauchtDatenbank } from './hilfen'

// Phase 8c mit PV-Magnet (Entscheid 0082): Die Administration erfasst eine Käserei mit Kühlung von Hand, sieht Punkte,
// Aufschlüsselung (nur PV) und Schätzung, verwirft zuerst ohne Grund (Fehler), legt es auf «Später» und übernimmt: Es
// kommt ohne Lead in «In Arbeit» (Stufe, nächster Schritt, Verlauf, Rechner), der Lead entsteht erst mit «An Verkauf
// übergeben». Am Handy: Liste und Akte ohne Verstösse gegen die Barrierefreiheit.

test.describe.configure({ mode: 'serial' })
brauchtDatenbank()

const kennung = String(Date.now()).slice(-5)
const titel = `E2E Käserei ${kennung}`

/** WCAG 2.1 AA; Meldungen ausgenommen. */
async function verstoesse(page: Page): Promise<string[]> {
  await page.evaluate(
    'Promise.all(document.getAnimations().filter((a) => !(a.timeline && "source" in a.timeline)).map((a) => a.finished.catch(() => null)))',
  )
  const ergebnis = await new AxeBuilder({ page })
    .exclude('[data-sonner-toaster]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  return ergebnis.violations.map(
    (v) =>
      `${v.id}: ${v.nodes
        .map((n) => n.target.join(' '))
        .slice(0, 3)
        .join(' | ')}`,
  )
}

test('Grossprojekt erfassen, bewerten, beobachten und bewilligen', async ({ page }) => {
  test.slow()
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/contracting')
  await expect(page.getByRole('heading', { name: 'Grossprojekte', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Grossprojekt erfassen' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Titel').fill(titel)
  await dialog.getByLabel('Quelle (Link oder Fundort)').fill('Gespräch an der Messe')
  await dialog.getByLabel('PLZ').fill('1630')
  await dialog.getByLabel('Gemeinde').fill('Bulle')
  await dialog.getByLabel('Bauherrschaft', { exact: true }).fill('Fromagerie Test SA')
  await dialog.getByRole('combobox', { name: 'Art der Bauherrschaft' }).click()
  await page.getByRole('option', { name: 'Firma', exact: true }).click()
  await dialog.getByRole('combobox', { name: 'Nutzung' }).click()
  await page.getByRole('option', { name: 'Kühlung' }).click()
  await dialog.getByLabel('Geeignete Dachfläche (m²)').fill('1200')
  await dialog.getByRole('combobox', { name: 'Heizung', exact: true }).click()
  await page.getByRole('option', { name: 'Öl' }).click()
  await dialog.getByLabel('Heizung seit (Jahr)').fill('1995')
  await dialog.getByRole('button', { name: 'Speichern' }).click()

  // Die Akte öffnet sich gleich: Punkte, Aufschlüsselung, Schätzung.
  const akte = page.getByRole('dialog', { name: titel })
  await expect(akte).toContainText(/\d+ Punkte/)
  await expect(akte).toContainText('Grösse · 216 kWp')
  await expect(akte).toContainText('Eigenverbrauch · Kühlung')
  await expect(akte).toContainText('Wer entscheidet · Firma')
  await expect(akte).toContainText('216 kWp')
  await expect(akte).toContainText('Rp./kWh')
  // Recherche zu Eigentümer und Ansprechperson folgt vom Zeitplan; verantwortlich bei uns ist änderbar.
  await expect(akte.getByRole('heading', { name: 'Eigentümer und Ansprechperson' })).toBeVisible()
  await expect(akte).toContainText('Die Recherche folgt')
  await expect(akte.getByRole('combobox', { name: /Verantwortlich bei uns/ })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await akte.getByRole('button', { name: 'Nein', exact: true }).click()
  let frage = page.getByRole('dialog', { name: 'Nein zu diesem Grossprojekt' })
  await frage.getByRole('button', { name: 'Nein', exact: true }).click()
  await expect(frage.getByText('Bitte ausfüllen.')).toBeVisible()
  await frage.getByRole('button', { name: 'Abbrechen' }).click()

  await akte.getByRole('button', { name: 'Später' }).click()
  frage = page.getByRole('dialog', { name: 'Grossprojekt später anschauen' })
  await frage.getByLabel('Grund').fill('Dachsanierung abwarten')
  await frage.getByRole('button', { name: 'Später' }).click()
  await expect(frage).toBeHidden()
  await expect(akte).toContainText('Dachsanierung abwarten')
  await expect(akte.getByText('Später', { exact: true })).toBeVisible()

  // Übernehmen: Das Grossprojekt öffnet als Projekt-Akte (In Arbeit bis zum Vertrag), noch ohne Lead.
  await akte.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(page.getByRole('heading', { name: 'Fromagerie Test SA', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Zum Lead' })).toBeHidden()
  // Erst «An Verkauf übergeben» legt Kunde und Lead an.
  await page.getByRole('button', { name: 'An Verkauf übergeben' }).click()
  const uebergabe = page.getByRole('dialog', { name: /an den Verkauf übergeben\?/ })
  await expect(uebergabe).toContainText('Legt Kunde und Lead an')
  await uebergabe.getByRole('button', { name: 'An Verkauf übergeben' }).click()
  await expect(page.getByRole('link', { name: 'Zum Lead' })).toBeVisible()
  const stufen = page.getByRole('list', { name: 'Stufen bis zum Vertrag' })
  await expect(stufen.getByRole('button', { name: /Qualifizieren/ })).toHaveAttribute('aria-current', 'step')
  await page.getByRole('button', { name: 'Weiter: Erstkontakt' }).click()
  await expect(stufen.getByRole('button', { name: /Erstkontakt/ })).toHaveAttribute('aria-current', 'step')
  await page.getByLabel('Was ist als Nächstes zu tun?').fill('Betriebsleiter anrufen')
  await page.getByLabel('Bis wann?').fill('2030-01-15')
  await page.getByRole('button', { name: 'Speichern' }).first().click()
  await expect(page.getByText('Nächster Schritt: Betriebsleiter anrufen (bis 15.01.2030)')).toBeVisible()
  await page.getByRole('group', { name: 'Art des Eintrags' }).getByRole('button', { name: 'Anruf' }).click()
  await page.getByLabel('Was ist passiert?').fill('Interessiert, Termin im Januar')
  await page.getByRole('button', { name: 'Festhalten' }).click()
  await expect(page.getByText('Interessiert, Termin im Januar')).toBeVisible()
  await expect(page.getByText('Kunde spart pro Jahr')).toBeVisible()
  // Besichtigung vor Ort: Punkte abhaken, Problem mit Notiz, abschliessen schreibt den Verlauf.
  await page
    .getByRole('group', { name: 'Dach: Zustand und Alter der Eindeckung' })
    .getByRole('button', { name: 'In Ordnung' })
    .click()
  await page
    .getByRole('group', { name: 'Zähler und Netzanschluss (Trafo, Anschlussleistung)' })
    .getByRole('button', { name: 'Problem' })
    .click()
  await page.getByLabel('Was ist das Problem?').fill('Trafo zu klein')
  await page.getByRole('button', { name: 'Besichtigung abschliessen' }).click()
  await expect(page.getByText('Besichtigung abgeschlossen: 1 Punkt(e) mit Problem')).toBeVisible()
  // Potenzialanalyse für den Kunden in seiner Sprache (Französisch), nur ansehen.
  await page.getByRole('button', { name: 'Potenzialanalyse' }).click()
  const fenster = page.getByRole('dialog')
  await expect(fenster.getByLabel('Betreff')).toHaveValue(/Analyse de potentiel solaire/)
  expect(await verstoesse(page)).toEqual([])
  await fenster.getByRole('button', { name: 'Abbrechen' }).click()
  // Dossier an Youdera: Hinweis ohne Einverständnis, senden legt die Mail in den Ausgangskorb.
  await page.getByRole('button', { name: 'Dossier an Youdera' }).click()
  await expect(fenster.getByText(/Einverständnis des Kunden/)).toBeVisible()
  await fenster.getByLabel('An').fill('angebote@youdera.test')
  await fenster.getByRole('button', { name: 'Senden' }).click()
  await expect(page.getByRole('button', { name: 'Dossier nochmals senden' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  // In «In Arbeit» steht es unter «Erstkontakt» mit dem nächsten Schritt.
  // Zurück aus der Akte führt nach «In Arbeit».
  await page.getByRole('button', { name: /^In Arbeit/ }).click()
  const spalte = page.getByRole('region', { name: 'Erstkontakt' })
  await expect(spalte.getByRole('button', { name: /Fromagerie Test SA.*Betriebsleiter anrufen/ }).first()).toBeVisible()

  // Dachsuche: Stand bei den Annahmen, die Administration kann sie anhalten und wieder starten.
  await page.goto('/#/contracting?ansicht=annahmen')
  await expect(page.getByRole('heading', { name: 'Dachsuche' })).toBeVisible()
  await expect(page.getByText(/von [\d'’]+ Gebieten durchsucht/)).toBeVisible()
  await expect(page.getByText(/Diese Woche \d+ von \d+ neuen Grossprojekten/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Suchgebiet und Grössen' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Gebiete \(\d+\)/ })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Genf durchsuchen' })).toBeChecked()
  const schalter = page.getByRole('switch', { name: 'Dachsuche aktiv' })
  await expect(schalter).toBeChecked()
  expect(await verstoesse(page)).toEqual([])
  await schalter.click()
  await expect(schalter).not.toBeChecked()
  await expect(page.getByText('Angehalten', { exact: true })).toBeVisible()
  await schalter.click()
  await expect(schalter).toBeChecked()
})

test.describe('am Handy', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test('Liste und Akte', async ({ page }) => {
    await anmelden(page, 'admin@test.local')
    await page.goto('/#/contracting?ansicht=alle')
    await page.getByRole('cell', { name: new RegExp(titel) }).click()
    // Bewilligt: Projekt-Akte als ganze Seite.
    await expect(page.getByText('Warum es passt')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Zum Lead' })).toBeVisible()
    expect(await verstoesse(page)).toEqual([])
  })
})
