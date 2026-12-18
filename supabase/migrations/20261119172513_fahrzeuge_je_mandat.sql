-- Fahrzeuge je Mandat (Chris 18.12.2026: «wir behalten nur ev9 und cupra»).
-- Halora sieht nur seine Fahrzeuge, die übrigen bleiben bei Dimension Solaire (nichts gelöscht).
-- Geräte bleiben gemeinsam: dazu gibt es noch keinen Entscheid.

create or replace function intern.mandatstabellen()
returns text[]
language sql
immutable
as $$
  select array[
    'kontakte', 'objekte', 'verkaufschancen', 'offerten', 'kalkulationen', 'projekte', 'werkvertraege', 'zahlungsplan',
    'einsaetze', 'rapporte', 'nachtraege', 'baustellen_meldungen', 'rechnungen', 'rechnung_zahlungen',
    'service_faelle', 'garantiefaelle', 'anlagen', 'wartungsvertraege', 'wartung_angebote', 'aufgaben',
    'ausgangskorb', 'kalender_eintraege', 'aktivitaeten', 'dokumente', 'grossprojekte', 'ausschreibungen',
    'anschreiben', 'eingangsrechnungen', 'kreditor_zahlungen', 'bestellungen', 'lager_bestellliste',
    'erwartete_eingaenge', 'material_zahlungen', 'fixkosten', 'konto_buchungen', 'zahllaeufe', 'mwst_abrechnungen',
    'monatsabschluesse', 'finanz_konten', 'finanz_einstellungen', 'spesen', 'spesen_auszahlungen', 'kampagnen',
    'marketing_kampagnen', 'newsletter', 'social_posts', 'lead_einkauf', 'empfehlungen', 'bewertungsanfragen',
    'eturnity_eingang', 'posteingang', 'firmen', 'fahrzeuge'
  ]::text[]
$$;

select intern.richte_mandat_ein('fahrzeuge');

-- Kia EV9 und Cupra Tavascan gehen zu Halora (Bezeichnung oder Marke/Modell, Kennzeichen fehlt noch).
update public.fahrzeuge
   set mandant = 'halora'
 where mandant = 'dimension'
   and (coalesce(bezeichnung, '') || ' ' || coalesce(marke_modell, '')) ~* '(ev ?9|tavascan)';

select intern.mandatslogik_einrichten();
