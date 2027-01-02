-- Schritt «IAT» heisst auf Deutsch «Fertigstellungsanzeige» (Chris 02.01.2027, Karte nach Prüfrunde 6: französischer
-- Rest im Mandat Halora, das nur Deutsch hat). Französisch bleibt «IAT». Nur geändert, wo noch der alte Name steht.
update public.ablauf_schritte set name_de = 'Fertigstellungsanzeige' where schluessel = 'iat' and name_de = 'IAT';

select intern.mandatslogik_einrichten();
