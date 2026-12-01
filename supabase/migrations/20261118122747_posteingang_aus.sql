-- Chris, 1.12.2026: «entferne posteingang aus dem crm, das machen wir im outlook, sonst sind die aufgaben zu
-- unübersichtlich». Der Posteingang wird ausgeblendet, nicht gelöscht: Tabellen und Funktionen bleiben, der
-- Zeitplan holt aber keine Mails mehr für den Posteingang und erinnert nicht mehr an Antwortfristen.
-- Schalter `einstellungen.posteingang.aus` (nur Administration); auf false gesetzt läuft alles wieder wie vorher.
-- Mails in der Akte des Kunden (Zeitplan-Job «mails») sind davon nicht betroffen.

insert into public.einstellungen (schluessel, wert)
values ('posteingang', '{"aus": true}'::jsonb)
on conflict (schluessel) do update set wert = public.einstellungen.wert || '{"aus": true}'::jsonb;
