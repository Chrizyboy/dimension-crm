import { createFileRoute } from '@tanstack/react-router'
import { KeinZugriff } from '@/layouts/KeinZugriff'
import { DesignSeite } from '@/layouts/design/DesignSeite'
import { hatRecht } from '@/lib/rechte'
import { useAnmeldung } from '@/stores/anmeldung'

/**
 * Design-Übersicht (#/design): Werkzeug für die Gestaltung, nur für die Administration (Prüfung 1.1.2027: war für jede
 * Rolle offen). Ohne Anmeldung (lokale Vorschau ohne Datenbank) bleibt sie offen.
 */
export const Route = createFileRoute('/design')({
  component: function Design() {
    const ich = useAnmeldung((z) => z.ich)
    if (ich && !hatRecht(ich, 'admin')) return <KeinZugriff />
    return <DesignSeite />
  },
})
