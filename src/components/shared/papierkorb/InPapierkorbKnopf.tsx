import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, type ButtonProps } from '@/components/ui/button'
import { MenueEintrag } from '@/components/ui/menue'
import { usePapierkorb, type PapierkorbZiel } from './usePapierkorb'

/**
 * Knopf «In den Papierkorb» mit Rückfrage, für Akten und Dialoge in jedem Bereich.
 * `nurSymbol` für Tabellenzeilen (mit `knopfText`, wenn mehrere Zeilen denselben Knopf haben, z. B. «Zahlung entfernen»).
 * In einem «⋯»-Menü stattdessen `PapierkorbMenueEintrag` mit `usePapierkorb`.
 */
export function InPapierkorbKnopf({
  nurSymbol,
  size,
  className,
  knopfText,
  ...ziel
}: PapierkorbZiel & { nurSymbol?: boolean; size?: ButtonProps['size']; className?: string; knopfText?: string }) {
  const { t } = useTranslation()
  const { frage, dialog } = usePapierkorb(ziel)
  return (
    <>
      <Button
        variant="ghost"
        size={nurSymbol ? 'icon' : size}
        className={className}
        aria-label={nurSymbol ? (knopfText ?? t('papierkorb.knopf')) : undefined}
        title={nurSymbol ? (knopfText ?? t('papierkorb.knopf')) : undefined}
        onClick={(e) => {
          e.stopPropagation()
          frage()
        }}
      >
        <Trash2 />
        {!nurSymbol && t('papierkorb.knopf')}
      </Button>
      {dialog}
    </>
  )
}

/** Eintrag «In den Papierkorb» für ein «⋯»-Menü; der Dialog kommt aus `usePapierkorb` (ausserhalb des Menüs). */
export function PapierkorbMenueEintrag({ onSelect }: { onSelect: () => void }) {
  const { t } = useTranslation()
  return (
    <MenueEintrag gefahr onSelect={onSelect}>
      <Trash2 />
      {t('papierkorb.knopf')}
    </MenueEintrag>
  )
}

// Löschen braucht man selten: in einer Knopfleiste steht der Knopf am PC immer unter «Mehr» (Entscheid 0058).
InPapierkorbKnopf.selten = true
