-- Werkvertrag je Mandat (Chris 30.12.2026): Im Mandat Halora lautet der Werkvertrag auf «Halora Energie AG,
-- Aarauerstrasse 7, 5630 Muri», nicht mehr auf Dimension Solaire. Die Angaben stehen als Daten unter
-- `einstellungen.werkvertrag.mandate.halora` und überschreiben dort die gemeinsamen Angaben; im Mandat Dimension
-- ändert sich nichts. Die UID ist noch nicht bekannt und steht darum nicht im Vertrag (der Vertrag nennt auch bei
-- Dimension keine). Telefon und E-Mail sind die von halora.ch. Ändern kann es die Administration im Mandat Halora
-- unter Verträge › Einstellungen.
update public.einstellungen
   set wert = jsonb_set(
         wert,
         '{mandate}',
         coalesce(wert -> 'mandate', '{}'::jsonb) || jsonb_build_object(
           'halora', jsonb_build_object(
             'firma', 'Halora Energie AG',
             'marke', 'halora',
             'adresse', 'Aarauerstrasse 7, 5630 Muri',
             'unterzeichner', 'Chris Rosenberg',
             'ansprechperson', '',
             'telefon_de', '+41 56 675 87 45',
             'telefon_fr', null,
             'email', 'info@halora.ch')))
 where schluessel = 'werkvertrag'
   and not coalesce(wert -> 'mandate', '{}'::jsonb) ? 'halora';
