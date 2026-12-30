-- Halora Energie AG (Chris 30.12.2026, Karte «Ja, überall mit AG»): Die Firma des Mandats Halora heisst rechtlich
-- «Halora Energie AG». Der Name steht auf neuen Rechnungen und in den Firmenangaben der Akten. Die Marke im
-- Absender von Mails («Halora Energie», Tabelle `mandate`) bleibt. Bereits versandte PDFs ändern sich nicht.
update public.firmen
   set name = 'Halora Energie AG'
 where mandant = 'halora'
   and name = 'Halora Energie';
