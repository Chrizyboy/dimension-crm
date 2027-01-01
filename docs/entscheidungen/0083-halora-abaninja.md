# 0083 Halora und AbaNinja: Freigabe, eigenes Konto, zurück ins CRM

Stand: 01.01.2027 (Chris)

## Entscheid

- Lieferantenrechnungen werden in Halora Work hochgeladen. Im Mandat Halora geben Chris oder Andy frei, nie wer
  hochgeladen hat. Danach geht das PDF von selbst an die Beleg-Adresse von AbaNinja (Ausgangskorb, freigegeben).
- Kundenrechnungen (Anzahlung, Zwischen-, Schlussrechnung) gibt im Mandat Halora nur Chris oder Andy frei.
  «Freigeben und stellen» ist die Freigabe: Nummer und Frist sind fest, das PDF im Halora-Stil liegt bei der Rechnung
  (auch fürs Kundenportal), und die Rechnung geht als Entwurf an AbaNinja. Der Abgleich holt Stand und Zahlungen
  zurück (im Zeitplan jede Stunde).
- Halora hat ein eigenes AbaNinja-Konto (Karte 01.01.2027). Zugang nur als Secrets `ABANINJA_KONTO_HALORA` und
  `ABANINJA_TOKEN_HALORA`, Beleg-Adresse unter Rechnungen › Firmen & Einstellungen im Mandat Halora. Ohne eigenes Konto schreibt
  Halora nie ins Konto von Dimension.
- Dimension bleibt unverändert («Dimension gibt es nachher nicht mehr»).

## Umsetzung

- Migration `halora_abaninja`: `intern.eingang_pruefer(mandat)`, `intern.eingang_belegadresse(mandat)`, Beleg wird
  nachgeholt, wenn die Adresse später kommt; Trigger `zz_freigabe` auf `rechnungen` (Fehler
  `finanzen.rechnung_freigabe`), `rechnung_darf_freigeben()`, `abaninja_zu_uebergeben`, `abaninja_uebergabe_fehler`,
  `abaninja_abgleich_anwenden_mandat`. Rechnungsnummer zählt über beide Mandate (sonst war die erste Halora-Rechnung
  eines Jahres doppelt).
- Edge Functions: `_shared/abaninja.ts` (`imMandat`, Konto je Mandat), `_shared/abaninja_crm.ts`
  (`rechnungUebergeben`, legt den Kunden bei Halora selbst an), Zeitplan-Job `abaninja_halora`.
- App: `StellenDialog` («Freigeben und stellen»), `haloraNachStellen`, `HaloraAbaninja` in der Akte.

## Offen

- Das echte Antwortformat von AbaNinja (QR-Referenz der Rechnung) ist ungeprüft; unser PDF trägt IBAN und Mitteilung
  «Rechnung <Nr>», nicht die QR-Referenz aus AbaNinja.
