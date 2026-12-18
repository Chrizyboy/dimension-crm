; Startmenü und Desktop zeigen «Halora Work» (Chris 18.12.2026, für alle).
; Warum als Hook statt neuem productName: productName bestimmt bei Tauri Installationsordner und Uninstall-Eintrag.
; Ein neuer Name gäbe eine zweite Installation neben der alten, und die automatischen Updates liefen ins Leere.
; Darum bleibt die Installation technisch «Dimension Work», nur die Verknüpfungen heissen neu.

!macro NSIS_HOOK_POSTINSTALL
  ${If} ${FileExists} "$SMPROGRAMS\Dimension Work.lnk"
    Delete "$SMPROGRAMS\Halora Work.lnk"
    Rename "$SMPROGRAMS\Dimension Work.lnk" "$SMPROGRAMS\Halora Work.lnk"
  ${EndIf}
  ${If} ${FileExists} "$DESKTOP\Dimension Work.lnk"
    Delete "$DESKTOP\Halora Work.lnk"
    Rename "$DESKTOP\Dimension Work.lnk" "$DESKTOP\Halora Work.lnk"
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  Delete "$SMPROGRAMS\Halora Work.lnk"
  Delete "$DESKTOP\Halora Work.lnk"
!macroend
