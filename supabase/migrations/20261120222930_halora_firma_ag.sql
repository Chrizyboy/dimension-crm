-- Halora Energie AG (Chris 30.12.2026, Karte «Ja, überall mit AG»): Die Firma des Mandats Halora heisst rechtlich
-- «Halora Energie AG». Der Name steht auf neuen Rechnungen und in den Firmenangaben der Akten. Die Marke im
-- Absender von Mails («Halora Energie», Tabelle `mandate`) bleibt. Bereits versandte PDFs ändern sich nicht.
-- Mail und Telefon (von halora.ch) stehen im Kopf des Halora-Briefblatts; nur gesetzt, wo noch nichts steht.
-- Die UID trägt die Administration unter Einstellungen ein, sobald die AG eingetragen ist (`mwst_nr`).
update public.firmen
   set name = 'Halora Energie AG',
       email = coalesce(nullif(email, ''), 'info@halora.ch'),
       telefon = coalesce(nullif(telefon, ''), '+41 56 675 87 45')
 where mandant = 'halora'
   and name in ('Halora Energie', 'Halora Energie AG');
