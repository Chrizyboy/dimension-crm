import { createFileRoute } from '@tanstack/react-router'
import { Suspense } from 'react'
import { KeinZugriff } from '@/layouts/KeinZugriff'
import { darfModul } from '@/lib/rechte'
import { lagerMeta, LagerSeite } from '@/modules/purchasing'
import { useAnmeldung } from '@/stores/anmeldung'

/** Lager Bulle: suchen, «Lager buchen» mit 3D-Vorschau, Liste nach Bereich (#/stock). */
export const Route = createFileRoute('/stock')({
  component: function Lager() {
    const ich = useAnmeldung((z) => z.ich)
    if (!darfModul(lagerMeta, ich)) return <KeinZugriff />
    return (
      <Suspense>
        <LagerSeite />
      </Suspense>
    )
  },
})
