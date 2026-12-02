/**
 * Adresse eines Datensatzes in der App, für Links aus Aufgaben, Benachrichtigungen und dem Protokoll der
 * Automationen. Dieselbe Zuordnung hat die Datenbank in intern.automation_ziel; hier nur für die Anzeige.
 */
export function zielVon(tabelle: string | null | undefined, id: string | null | undefined): string | null {
  if (!tabelle || !id) return null
  const pfad: Record<string, string> = {
    verkaufschancen: `/sales?lead=${id}`,
    offerten: `/quotes?offerte=${id}`,
    projekte: `/projects?projekt=${id}`,
    rechnungen: `/invoices?rechnung=${id}`,
    wartungsvertraege: '/aftersales?reiter=wartung',
    service_faelle: `/aftersales?fall=${id}`,
    kontakte: `/customers?kunde=${id}`,
    ausgangskorb: `/outbox?eintrag=${id}`,
    ausschreibungen: `/tenders?dossier=${id}`,
    fahrzeuge: `/fleet?fahrzeug=${id}`,
    geraete: `/fleet?ansicht=geraete&geraet=${id}`,
    qualifikationen: '/staff',
    personen: `/staff?person=${id}`,
    // Bezüge, die Aufgaben und Glocken aus Einkauf, Baustelle, Grossprojekten, Aftersales und Marketing tragen.
    werkvertraege: `/workcontracts?vertrag=${id}`,
    bestellungen: `/purchasing?bestellung=${id}`,
    rapporte: `/fieldwork?reiter=rapporte&rapport=${id}`,
    grossprojekte: `/contracting?projekt=${id}`,
    anlagen: `/aftersales?anlage=${id}`,
    aufgaben: `/tasks?aufgabe=${id}`,
    kampagnen: `/marketing?kampagne=${id}`,
  }
  return pfad[tabelle] ?? null
}

/** Nur Adressen innerhalb der App («/…») öffnen; externe Ziele (SharePoint) gehen in ein neues Fenster. */
export function istAppZiel(ziel: string): boolean {
  return ziel.startsWith('/') && !ziel.startsWith('//')
}
